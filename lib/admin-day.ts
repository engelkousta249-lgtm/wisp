/**
 * Pure helpers for the admin day view (client and server, unit-tested):
 * booking phases, the notebook-style slot list and the counters.
 */
import { SLOT_CAPACITY_PER_BARBER, HOURS } from "./config";
import type { Barber } from "./barbers";
import { slotGrid, workingIntervals, SLOT_MIN } from "./availability";
import { athensToUtc } from "./time";
import type { AdminBooking, Block } from "./types";

export type Phase = "upcoming" | "now" | "done" | "noshow" | "cancelled";

/** Done = marked "Ήρθε", or confirmed and its slot has ended. */
export function phaseOf(b: Pick<AdminBooking, "status" | "startAt" | "endAt">, nowMs: number): Phase {
  if (b.status === "cancelled") return "cancelled";
  if (b.status === "no_show") return "noshow";
  if (b.status === "completed" || Date.parse(b.endAt) <= nowMs) return "done";
  if (Date.parse(b.startAt) <= nowMs) return "now";
  return "upcoming";
}

export type DayGroups = {
  active: AdminBooking[]; // upcoming + in progress, by start time
  done: AdminBooking[]; // completed + no-show, latest first
  cancelled: AdminBooking[];
  revenue: number; // completed only
  estimate: number; // still to come
};

export function groupDay(bookings: AdminBooking[], nowMs: number): DayGroups {
  const g: DayGroups = { active: [], done: [], cancelled: [], revenue: 0, estimate: 0 };
  for (const b of bookings) {
    const p = phaseOf(b, nowMs);
    if (p === "cancelled") g.cancelled.push(b);
    else if (p === "done" || p === "noshow") {
      g.done.push(b);
      if (p === "done") g.revenue += b.totalPrice;
    } else {
      g.active.push(b);
      g.estimate += b.totalPrice;
    }
  }
  g.active.sort((a, b) => a.startAt.localeCompare(b.startAt) || a.createdAt.localeCompare(b.createdAt));
  g.done.sort((a, b) => b.startAt.localeCompare(a.startAt));
  return g;
}

type BlockLike = Pick<Block, "barberId" | "startAt" | "endAt">;

/** Blocks (the barber's or whole-shop) covering every working interval = day off. */
export function isDayOff(barber: Barber, date: string, blocks: BlockLike[], hours: typeof HOURS = HOURS): boolean {
  const intervals = workingIntervals(barber, date, hours);
  if (!intervals.length) return true;
  const mine = blocks.filter((b) => b.barberId === null || b.barberId === barber.id);
  const at = (m: number) => athensToUtc(date, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`).getTime();
  return intervals.every(([open, close]) => mine.some((b) => Date.parse(b.startAt) <= at(open) && Date.parse(b.endAt) >= at(close)));
}

export type SlotCell = { used: number; blocked: boolean; working: boolean };
export type SlotLine = {
  time: string;
  startMs: number;
  /** Active bookings of this slot (not done / cancelled), barber order then created. */
  items: AdminBooking[];
  cells: Record<string, SlotCell>;
  /** Every working barber is blocked in this slot. */
  closed: boolean;
};

/**
 * The day as the notebook: one line per 30′ slot inside working hours.
 * For today, slots that have ended drop off (their bookings are in "done").
 * `barberFilter` hides the other barber's bookings and chairs.
 */
export function daySlots(input: {
  date: string;
  bookings: AdminBooking[];
  blocks: BlockLike[];
  nowMs: number;
  barbers: Barber[];
  hours?: typeof HOURS;
  barberFilter?: string | null;
}): SlotLine[] {
  const { date, bookings, blocks, nowMs, hours = HOURS, barberFilter } = input;
  const barbers = barberFilter ? input.barbers.filter((b) => b.id === barberFilter) : input.barbers;
  const grid = slotGrid({
    date,
    bookings: bookings.filter((b) => b.status === "confirmed" || b.status === "completed"),
    blocks,
    now: new Date(0),
    minLeadMin: 0,
    barbers,
    hours,
    capacity: SLOT_CAPACITY_PER_BARBER,
  });
  const order = new Map(input.barbers.map((b, i) => [b.id, i]));
  const active = bookings.filter((b) => {
    const p = phaseOf(b, nowMs);
    return (p === "upcoming" || p === "now") && (!barberFilter || b.barberId === barberFilter);
  });
  const lines: SlotLine[] = grid.map((row) => {
    const cells: Record<string, SlotCell> = {};
    for (const b of barbers) {
      const s = row.barbers[b.id];
      cells[b.id] = s ? { used: s.used, blocked: s.blocked, working: true } : { used: 0, blocked: false, working: false };
    }
    const working = Object.values(cells).filter((c) => c.working);
    return {
      time: row.time,
      startMs: row.startMs,
      items: active
        .filter((b) => Date.parse(b.startAt) === row.startMs)
        .sort((a, b) => (order.get(a.barberId) ?? 9) - (order.get(b.barberId) ?? 9) || a.createdAt.localeCompare(b.createdAt)),
      cells,
      closed: working.length > 0 && working.every((c) => c.blocked),
    };
  });
  // Bookings outside the grid (old times, hours changed): still shown, at their own time.
  const placed = new Set(lines.flatMap((l) => l.items.map((b) => b.id)));
  for (const b of active) {
    if (placed.has(b.id)) continue;
    const startMs = Date.parse(b.startAt);
    let line = lines.find((l) => l.startMs === startMs);
    if (!line) {
      const d = new Date(startMs);
      const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Athens", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
      line = { time, startMs, items: [], cells: {}, closed: false };
      lines.push(line);
    }
    line.items.push(b);
  }
  lines.sort((a, b) => a.startMs - b.startMs);
  return lines.filter((l) => l.startMs + SLOT_MIN * 60_000 > nowMs || l.items.length > 0);
}

/** Places left in a day: every open future slot × chairs, minus taken. */
export function freePlaces(lines: SlotLine[], nowMs: number, capacity = SLOT_CAPACITY_PER_BARBER): number {
  let n = 0;
  for (const l of lines) {
    if (l.startMs + SLOT_MIN * 60_000 <= nowMs) continue;
    for (const c of Object.values(l.cells)) if (c.working && !c.blocked) n += Math.max(0, capacity - c.used);
  }
  return n;
}

/** People booked (active + done, not cancelled / no-show). */
export const peopleCount = (bookings: Pick<AdminBooking, "status">[]) =>
  bookings.filter((b) => b.status === "confirmed" || b.status === "completed").length;

/** Next booking that hasn't started yet (or is in progress), across barbers. */
export function nextBooking(bookings: AdminBooking[], nowMs: number): AdminBooking | null {
  return (
    bookings
      .filter((b) => b.status === "confirmed" && Date.parse(b.endAt) > nowMs)
      .sort((a, b) => a.startAt.localeCompare(b.startAt) || a.createdAt.localeCompare(b.createdAt))[0] ?? null
  );
}

/** "σε 25′", "σε 1 ώρα 10′", "τώρα". */
export function inLabel(startMs: number, nowMs: number): string {
  const m = Math.round((startMs - nowMs) / 60_000);
  if (m <= 0) return "τώρα";
  if (m < 60) return `σε ${m}′`;
  const h = Math.floor(m / 60), r = m % 60;
  return `σε ${h} ${h === 1 ? "ώρα" : "ώρες"}${r ? ` ${r}′` : ""}`;
}
