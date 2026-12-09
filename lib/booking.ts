/**
 * Booking domain logic shared by the public API, the booking server action,
 * the cancel page and the admin panel.
 */
import "server-only";
import { BOOKING, MAX_PARTY_SIZE, SLOT_CAPACITY_PER_BARBER } from "./config";
import { barberById } from "./barbers";
import { computeTotals } from "./services";
import { allocate, barbersWorkingOn, dayLoad, partyTimes, slotGrid, SLOT_MIN, type PlanItem } from "./availability";
import { getEffective } from "./settings";
import { seatsOf } from "./group";
export { planOf } from "./group";
import { addDays, athensDay, athensToUtc, todayAthens } from "./time";
import { repo } from "./db";
import { randomToken } from "./security";
import type { Booking, DayAvailability } from "./types";

const MIN = 60_000;

/** First and last bookable calendar day (Athens). */
export function bookingWindow(now = new Date()) {
  const first = todayAthens(now);
  return { first, last: addDays(first, BOOKING.daysAhead - 1) };
}

export function isInWindow(date: string, now = new Date()) {
  const { first, last } = bookingWindow(now);
  return date >= first && date <= last;
}

/** UTC range covering whole Athens days [from, to]. */
const dayRange = (from: string, to: string) => ({
  from: athensToUtc(from, "00:00").toISOString(),
  to: athensToUtc(addDays(to, 1), "00:00").toISOString(),
});

async function busyFor(from: string, to: string) {
  const r = repo();
  const { from: f, to: t } = dayRange(from, to);
  const [bookings, blocks] = await Promise.all([r.listBookings(f, t), r.listBlocks(f, t)]);
  return { bookings, blocks };
}

export const clampParty = (n: unknown) => Math.min(MAX_PARTY_SIZE, Math.max(1, Math.floor(Number(n) || 1)));

/**
 * For each day in the window: barbers that can take the whole party at some
 * time, and whether "any" can. Days with nothing are disabled in the calendar.
 */
export async function getDayAvailability(party = 1, now = new Date()): Promise<DayAvailability[]> {
  const { first, last } = bookingWindow(now);
  const [{ bookings, blocks }, eff] = await Promise.all([busyFor(first, last), getEffective()]);
  const out: DayAvailability[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) {
    const working = barbersWorkingOn(d, eff.barbers, eff.hours);
    if (!working.length) {
      out.push({ date: d, barbers: [], any: false });
      continue;
    }
    const day = dayRange(d, d);
    const mine = bookings.filter((b) => b.startAt >= day.from && b.startAt < day.to);
    const grid = slotGrid({ date: d, bookings: mine, blocks, now, barbers: eff.barbers, hours: eff.hours });
    const barbers = working.map((b) => b.id).filter((id) => partyTimes(grid, party, id).length > 0);
    out.push({ date: d, barbers, any: barbers.length > 0 || partyTimes(grid, party, "any").length > 0 });
  }
  return out;
}

/** Admin (in-shop) bookings: no online window limit, walk-ins "now", may overbook. */
export type BookingMode = { admin?: boolean; force?: boolean };
export const ADMIN_DAYS_AHEAD = 120;
/** Admin: a slot that started up to 29′ ago is still "now" for a walk-in. */
const ADMIN_LEAD = -(SLOT_MIN - 1);

function inWindowFor(date: string, now: Date, mode: BookingMode) {
  if (!mode.admin) return isInWindow(date, now);
  const first = todayAthens(now);
  return date >= addDays(first, -1) && date <= addDays(first, ADMIN_DAYS_AHEAD);
}

async function gridFor(date: string, now: Date, mode: BookingMode, capacity = SLOT_CAPACITY_PER_BARBER) {
  const [{ bookings, blocks }, eff] = await Promise.all([busyFor(date, date), getEffective()]);
  const grid = slotGrid({
    date,
    bookings,
    blocks,
    now,
    minLeadMin: mode.admin ? ADMIN_LEAD : undefined,
    barbers: eff.barbers,
    hours: eff.hours,
    capacity,
  });
  return { grid, load: dayLoad(bookings), eff };
}

export type TimeOption = { time: string; plan: PlanItem[]; left: number };

/** Times where the whole party fits with `choice` ("any" or a barber id), with the seating plan. */
export async function getSlots(date: string, choice: string, party = 1, now = new Date(), mode: BookingMode = {}): Promise<TimeOption[]> {
  if (!inWindowFor(date, now, mode)) return [];
  const { grid, load } = await gridFor(date, now, mode);
  return partyTimes(grid, clampParty(party), choice, load);
}

export type Person = { serviceIds: string[]; name: string | null };

export type CreateInput = {
  date: string;
  time: string;
  /** "any" or a barber id. */
  barberId: string;
  /** Person 1 is the contact. */
  people: Person[];
  firstName: string;
  lastName: string | null;
  phone: string | null;
  email: string | null;
  note: string | null;
};

export type CreateResult =
  | { ok: true; bookings: Booking[]; plan: PlanItem[] }
  | { ok: false; error: "unavailable" | "invalid" | "full" };

/**
 * Re-checks with fresh data, seats the party (allocate) and inserts every
 * person in one transaction. If someone took a chair in the meantime, tries
 * once more with a new plan before giving up.
 *
 * Admin: "full" means the slot exists but is 2/2; repeat with force to overbook.
 */
export async function createGroupBooking(input: CreateInput, now = new Date(), mode: BookingMode = {}): Promise<CreateResult> {
  const party = input.people.length;
  if (!inWindowFor(input.date, now, mode) || party < 1 || party > MAX_PARTY_SIZE) return { ok: false, error: "invalid" };

  for (let attempt = 0; attempt < 2; attempt++) {
    const { grid, load, eff } = await gridFor(input.date, now, mode, mode.force ? 99 : SLOT_CAPACITY_PER_BARBER);
    const totals = input.people.map((p) => computeTotals(p.serviceIds, eff.services));
    if (totals.some((t) => !t.items.length)) return { ok: false, error: "invalid" };

    const plan = allocate(grid, input.time, party, input.barberId, load);
    if (!plan) {
      if (mode.admin && !mode.force && grid.some((r) => r.time === input.time)) return { ok: false, error: "full" };
      return { ok: false, error: "unavailable" };
    }

    const seats = seatsOf(plan);
    const group = party > 1 ? { contactName: [input.firstName, input.lastName].filter(Boolean).join(" "), phone: input.phone, email: input.email } : null;
    const items = seats.map((seat, i) => {
      const t = totals[i];
      const start = athensToUtc(input.date, seat.time);
      const end = new Date(start.getTime() + SLOT_MIN * MIN);
      const own = input.people[i].name?.trim();
      return {
        barberId: seat.barberId,
        serviceIds: t.items.map((s) => s.id),
        services: t.items.map((s) => ({ id: s.id, name: s.name, price: s.finalPrice, duration: s.duration })),
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        blockedUntil: end.toISOString(),
        totalPrice: t.price,
        totalDuration: t.duration,
        firstName: i === 0 ? input.firstName : own || input.firstName,
        lastName: i === 0 || !own ? input.lastName : null,
        phone: input.phone,
        email: i === 0 ? input.email : null,
        note: i === 0 ? input.note : null,
        personLabel: party > 1 ? `Άτομο ${i + 1}` : null,
        cancelToken: randomToken(),
      };
    });

    const res = await repo().insertGroup({ group, items, capacity: SLOT_CAPACITY_PER_BARBER, force: Boolean(mode.force) });
    if (res.ok) return { ok: true, bookings: res.bookings, plan };
  }
  return { ok: false, error: mode.admin ? "full" : "unavailable" };
}

/** Customer can cancel online until `cancelCutoffMin` before the (first) start. */
export const canCustomerCancel = (b: Booking, now = new Date()) =>
  b.status === "confirmed" && Date.parse(b.startAt) - now.getTime() >= BOOKING.cancelCutoffMin * MIN;

/** The booking behind a cancel link, with the rest of its group (seat order). */
export async function bookingWithGroup(token: string): Promise<Booking[]> {
  const b = await repo().getBookingByToken(token);
  if (!b) return [];
  if (!b.groupId) return [b];
  const all = await repo().listGroup(b.groupId);
  return all.length ? all : [b];
}

export const barberName = (id: string) => barberById(id)?.name ?? id;

export const bookingDay = (b: Booking) => athensDay(new Date(b.startAt));

/** Admin sheets: the day's grid with chair counts (walk-in lead), and the load per barber. */
export async function getAdminGrid(date: string, now = new Date()) {
  if (!inWindowFor(date, now, { admin: true })) return { grid: [], load: {} };
  const { grid, load } = await gridFor(date, now, { admin: true });
  return { grid, load };
}

/** Admin "Αλλαγή ώρας": same capacity rule as booking; force overbooks. */
export async function moveBookingTo(id: string, date: string, time: string, barberId: string, force: boolean, now = new Date()) {
  if (!inWindowFor(date, now, { admin: true })) return { ok: false as const, reason: "gone" as const };
  const start = athensToUtc(date, time);
  const end = new Date(start.getTime() + SLOT_MIN * MIN);
  return repo().moveBooking(id, barberId, start.toISOString(), end.toISOString(), SLOT_CAPACITY_PER_BARBER, force);
}
