/**
 * Slot engine, the shop's notebook as code. Pure functions, no I/O: shared by
 * the public API, the booking actions (which re-check before inserting) and
 * the admin panel (client side).
 *
 * - Every booking takes exactly ONE 30-minute slot, whatever the services.
 * - Each barber works 2 chairs: up to SLOT_CAPACITY_PER_BARBER bookings per slot.
 * - A slot is closed when it is outside hours, blocked, or too soon.
 * - Groups: a chosen barber fills his slot, then his next consecutive slot(s);
 *   "any" first tries one slot across barbers, then consecutive slots.
 */
import { BOOKING, CLOSED_DATES, HOURS, SLOT_CAPACITY_PER_BARBER, type TimeRange } from "./config";
import { BARBERS, type Barber } from "./barbers";
import { athensToUtc, fromMinutes, toMinutes, weekdayOf } from "./time";
import type { BookingStatus } from "./types";

export const SLOT_MIN = BOOKING.slotStepMin;
const MIN = 60_000;

export type BusyBooking = { barberId: string; startAt: string; status?: BookingStatus };
export type BusyBlock = { barberId: string | null; startAt: string; endAt: string };

/** Statuses that hold a chair (cancelled and no-show free it). */
export const holdsSlot = (status?: BookingStatus) => !status || status === "confirmed" || status === "completed";

function intersect(a: TimeRange[], b: TimeRange[]): [number, number][] {
  const out: [number, number][] = [];
  for (const x of a)
    for (const y of b) {
      const s = Math.max(toMinutes(x.open), toMinutes(y.open));
      const e = Math.min(toMinutes(x.close), toMinutes(y.close));
      if (e > s) out.push([s, e]);
    }
  return out;
}

/** Working intervals (minutes from midnight, Athens) for a barber on a day. */
export function workingIntervals(
  barber: Barber,
  date: string,
  hours: typeof HOURS = HOURS,
  closedDates: string[] = CLOSED_DATES,
): [number, number][] {
  if (closedDates.includes(date)) return [];
  const wd = weekdayOf(date);
  const shop = hours[wd];
  if (!shop || !barber.workDays.includes(wd)) return [];
  return intersect(shop, barber.hours?.[wd] ?? shop);
}

/** Barbers scheduled to work on a date, before bookings are considered. */
export const barbersWorkingOn = (date: string, barbers: Barber[] = BARBERS, hours: typeof HOURS = HOURS) =>
  barbers.filter((b) => workingIntervals(b, date, hours).length > 0);

export type SlotState = {
  /** Bookings holding a chair in this slot. */
  used: number;
  /** Places still bookable (0 when closed). */
  free: number;
  /** Bookable now: inside hours, not blocked, not too soon. */
  open: boolean;
  blocked: boolean;
};
export type GridRow = { time: string; m: number; startMs: number; barbers: Record<string, SlotState> };

export type GridInput = {
  date: string;
  bookings: BusyBooking[];
  blocks: BusyBlock[];
  now?: Date;
  /** Minutes from now before the first bookable start (default BOOKING.minLeadMin). */
  minLeadMin?: number;
  barbers?: Barber[];
  hours?: typeof HOURS;
  closedDates?: string[];
  capacity?: number;
};

/** Every 30′ slot of the day with, per working barber, how many chairs are taken. */
export function slotGrid(input: GridInput): GridRow[] {
  const {
    date,
    bookings,
    blocks,
    now = new Date(),
    barbers = BARBERS,
    hours = HOURS,
    closedDates = CLOSED_DATES,
    capacity = SLOT_CAPACITY_PER_BARBER,
  } = input;
  const earliest = now.getTime() + (input.minLeadMin ?? BOOKING.minLeadMin) * MIN;
  const rows = new Map<number, GridRow>();

  for (const barber of barbers) {
    const intervals = workingIntervals(barber, date, hours, closedDates);
    if (!intervals.length) continue;
    const mine = bookings.filter((b) => b.barberId === barber.id && holdsSlot(b.status));
    const blocked = blocks
      .filter((b) => b.barberId === null || b.barberId === barber.id)
      .map((b) => [Date.parse(b.startAt), Date.parse(b.endAt)] as const);

    for (const [open, close] of intervals) {
      for (let m = open; m + SLOT_MIN <= close; m += SLOT_MIN) {
        const time = fromMinutes(m);
        const startMs = athensToUtc(date, time).getTime();
        const endMs = startMs + SLOT_MIN * MIN;
        const isBlocked = blocked.some(([s, e]) => startMs < e && endMs > s);
        const used = mine.filter((b) => Date.parse(b.startAt) === startMs).length;
        const isOpen = !isBlocked && startMs >= earliest;
        const row = rows.get(m) ?? { time, m, startMs, barbers: {} };
        row.barbers[barber.id] = { used, blocked: isBlocked, open: isOpen, free: isOpen ? Math.max(0, capacity - used) : 0 };
        rows.set(m, row);
      }
    }
  }
  return [...rows.values()].sort((a, b) => a.m - b.m);
}

export type PlanItem = { time: string; barberId: string; count: number };

const freeAt = (row: GridRow | undefined, id: string) => row?.barbers[id]?.free ?? 0;

/**
 * Where a party of `party` people goes if they ask for `time` with `choice`
 * ("any" or a barber id). Null when the group can't be seated without
 * leaving a gap. `load` (bookings per barber that day) breaks ties for "any".
 */
export function allocate(grid: GridRow[], time: string, party: number, choice: string, load: Record<string, number> = {}): PlanItem[] | null {
  const idx = grid.findIndex((r) => r.time === time);
  if (idx < 0 || party < 1) return null;
  const consecutive = (i: number) => i === idx || (grid[i] && grid[i - 1] && grid[i].m === grid[i - 1].m + SLOT_MIN);

  // Most free chairs first; then the barber with fewer bookings that day.
  const order = (row: GridRow) =>
    Object.keys(row.barbers).sort((a, b) => freeAt(row, b) - freeAt(row, a) || (load[a] ?? 0) - (load[b] ?? 0));

  const fill = (ids: (row: GridRow) => string[]) => {
    const plan: PlanItem[] = [];
    let left = party;
    for (let i = idx; left > 0; i++) {
      const row = grid[i];
      if (!row || !consecutive(i)) return null;
      let took = 0;
      for (const id of ids(row)) {
        const take = Math.min(freeAt(row, id), left);
        if (take > 0) {
          plan.push({ time: row.time, barberId: id, count: take });
          left -= take;
          took += take;
        }
        if (!left) break;
      }
      if (!took) return null; // never leave an empty slot inside a group
    }
    return plan;
  };

  if (choice !== "any") return freeAt(grid[idx], choice) > 0 ? fill(() => [choice]) : null;

  const row = grid[idx];
  const total = Object.keys(row.barbers).reduce((s, id) => s + freeAt(row, id), 0);
  if (!total) return null;
  // Same slot across barbers when everyone fits, otherwise consecutive slots.
  return fill(order);
}

/** Free places for a choice at one slot ("any" = all barbers together). */
export const placesLeft = (row: GridRow, choice: string) =>
  choice === "any" ? Object.keys(row.barbers).reduce((s, id) => s + freeAt(row, id), 0) : freeAt(row, choice);

/** Bookings per barber on a day (tie-break for "any"). */
export const dayLoad = (bookings: BusyBooking[]) =>
  bookings.reduce<Record<string, number>>((acc, b) => {
    if (holdsSlot(b.status)) acc[b.barberId] = (acc[b.barberId] ?? 0) + 1;
    return acc;
  }, {});

/** Times where the whole party fits, with the seating plan for each. */
export function partyTimes(grid: GridRow[], party: number, choice: string, load: Record<string, number> = {}) {
  const out: { time: string; plan: PlanItem[]; left: number }[] = [];
  for (const row of grid) {
    const plan = allocate(grid, row.time, party, choice, load);
    if (plan) out.push({ time: row.time, plan, left: placesLeft(row, choice) });
  }
  return out;
}
