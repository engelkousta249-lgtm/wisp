/** Server-side data for the admin panel: one round-trip per view. */
import "server-only";
import { repo } from "./db";
import { addDays, athensDay, athensTime, athensToUtc, weekdayOf } from "./time";
import { phaseOf } from "./admin-day";
import type { AdminBooking, Block, Booking } from "./types";

export const toAdminBooking = (b: Booking): AdminBooking => ({
  id: b.id,
  barberId: b.barberId,
  services: b.services,
  startAt: b.startAt,
  endAt: b.endAt,
  totalPrice: b.totalPrice,
  firstName: b.firstName,
  lastName: b.lastName,
  phone: b.phone,
  email: b.email,
  note: b.note,
  status: b.status,
  groupId: b.groupId,
  personLabel: b.personLabel,
  createdAt: b.createdAt,
});

const utc = (d: string) => athensToUtc(d, "00:00").toISOString();

export type DayData = { date: string; bookings: AdminBooking[]; blocks: Block[] };

/** Every booking (any status) starting on the day, plus blocks overlapping it. */
export async function getDayData(date: string): Promise<DayData> {
  const r = repo();
  const [bookings, blocks] = await Promise.all([
    r.listBookings(utc(date), utc(addDays(date, 1)), { includeCancelled: true }),
    r.listBlocks(utc(date), utc(addDays(date, 1))),
  ]);
  return { date, bookings: bookings.map(toAdminBooking), blocks };
}

/** Per day: active booking count per barber; plus blocks (for days off). */
export type RangeData = {
  from: string;
  to: string;
  counts: Record<string, Record<string, number>>;
  blocks: Pick<Block, "barberId" | "startAt" | "endAt">[];
};

export async function getRangeData(from: string, to: string): Promise<RangeData> {
  const r = repo();
  const [stubs, blocks] = await Promise.all([
    r.listBookingStubs(utc(from), utc(addDays(to, 1))),
    r.listBlocks(utc(from), utc(addDays(to, 1))),
  ]);
  const counts: RangeData["counts"] = {};
  for (const s of stubs) {
    if (s.status === "cancelled" || s.status === "no_show") continue;
    const d = athensDay(new Date(s.startAt));
    (counts[d] ??= {})[s.barberId] = (counts[d][s.barberId] ?? 0) + 1;
  }
  return { from, to, counts, blocks: blocks.map(({ barberId, startAt, endAt }) => ({ barberId, startAt, endAt })) };
}

export type CustomerVisit = {
  id: string;
  date: string;
  time: string;
  barberId: string;
  services: string;
  price: number;
  status: "done" | "upcoming" | "noshow" | "cancelled";
};

export type Customer = {
  phone: string;
  name: string;
  visits: number;
  upcoming: number;
  noShows: number;
  cancellations: number;
  lastVisit: string | null;
  usual: string | null;
  blocked: boolean;
  history: CustomerVisit[];
};

/** Customers grouped by phone, most recently seen first. */
export async function getCustomers(now = new Date()): Promise<Customer[]> {
  const r = repo();
  const [bookings, blocked] = await Promise.all([r.listCustomerBookings(), r.listBlockedPhones()]);
  const blockedSet = new Set(blocked);
  const byPhone = new Map<string, Booking[]>();
  // A group shares the contact's phone: only person 1 counts as that customer's visit.
  for (const b of bookings)
    if (b.phone && (!b.groupId || b.personLabel === "Άτομο 1")) (byPhone.get(b.phone) ?? byPhone.set(b.phone, []).get(b.phone)!).push(b);

  const out: Customer[] = [];
  for (const [phone, list] of byPhone) {
    // list is newest first (repo order)
    const services = new Map<string, number>();
    const c: Customer = {
      phone,
      name: [list[0].firstName, list[0].lastName && list[0].lastName !== "—" ? list[0].lastName : ""].join(" ").trim(),
      visits: 0,
      upcoming: 0,
      noShows: 0,
      cancellations: 0,
      lastVisit: null,
      usual: null,
      blocked: blockedSet.has(phone),
      history: [],
    };
    for (const b of list) {
      const start = new Date(b.startAt);
      const status: CustomerVisit["status"] =
        b.status === "cancelled" ? "cancelled" : b.status === "no_show" ? "noshow" : b.status === "completed" || Date.parse(b.endAt) <= now.getTime() ? "done" : "upcoming";
      if (status === "done") {
        c.visits++;
        c.lastVisit ??= athensDay(start);
      } else if (status === "upcoming") c.upcoming++;
      else if (status === "noshow") c.noShows++;
      else c.cancellations++;
      if (status !== "cancelled") for (const s of b.services) services.set(s.name, (services.get(s.name) ?? 0) + 1);
      if (c.history.length < 40)
        c.history.push({
          id: b.id,
          date: athensDay(start),
          time: athensTime(start),
          barberId: b.barberId,
          services: b.services.map((s) => s.name).join(" + "),
          price: b.totalPrice,
          status,
        });
    }
    c.usual = [...services.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    out.push(c);
  }
  // Phones blocked without any stored booking (e.g. bookings deleted by retention).
  for (const phone of blockedSet) if (!byPhone.has(phone)) out.push({ phone, name: "—", visits: 0, upcoming: 0, noShows: 0, cancellations: 0, lastVisit: null, usual: null, blocked: true, history: [] });
  return out.sort((a, b) => (b.history[0]?.date ?? "").localeCompare(a.history[0]?.date ?? ""));
}

// ─── Σύνοψη ──────────────────────────────────────────────────────────────

export type SummaryPeriod = {
  from: string;
  to: string;
  /** Completed only ("Ήρθε" or slot ended without "Δεν ήρθε"). */
  revenue: number;
  completed: number;
  noShows: number;
  cancelled: number;
  perBarber: Record<string, number>;
  topService: { name: string; count: number } | null;
  /** People per weekday (0 = Δευτέρα), completed + upcoming. */
  byWeekday: number[];
};

function summarize(bookings: Booking[], from: string, to: string, nowMs: number): SummaryPeriod {
  const out: SummaryPeriod = { from, to, revenue: 0, completed: 0, noShows: 0, cancelled: 0, perBarber: {}, topService: null, byWeekday: [0, 0, 0, 0, 0, 0, 0] };
  const services = new Map<string, number>();
  for (const b of bookings) {
    const day = athensDay(new Date(b.startAt));
    if (day < from || day > to) continue;
    const p = phaseOf(b, nowMs);
    if (p === "cancelled") {
      out.cancelled++;
      continue;
    }
    if (p === "noshow") {
      out.noShows++;
      continue;
    }
    out.byWeekday[weekdayOf(day)]++;
    if (p !== "done") continue;
    out.completed++;
    out.revenue += b.totalPrice;
    out.perBarber[b.barberId] = (out.perBarber[b.barberId] ?? 0) + 1;
    for (const s of b.services) services.set(s.name, (services.get(s.name) ?? 0) + 1);
  }
  const top = [...services.entries()].sort((a, b) => b[1] - a[1])[0];
  out.topService = top ? { name: top[0], count: top[1] } : null;
  return out;
}

/** This week (Mon–Sun) and this month, plus the previous ones for comparison. */
export async function getSummary(today: string, now = new Date()) {
  const wd = weekdayOf(today);
  const week = { from: addDays(today, -wd), to: addDays(today, 6 - wd) };
  const month = { from: today.slice(0, 8) + "01", to: addDays(addDays(today.slice(0, 8) + "28", 4).slice(0, 8) + "01", -1) };
  const prevWeek = { from: addDays(week.from, -7), to: addDays(week.from, -1) };
  const prevMonthEnd = addDays(month.from, -1);
  const prevMonth = { from: prevMonthEnd.slice(0, 8) + "01", to: prevMonthEnd };
  const first = [week.from, month.from, prevWeek.from, prevMonth.from].sort()[0];
  const last = [week.to, month.to].sort().at(-1)!;
  const all = await repo().listBookings(utc(first), utc(addDays(last, 1)), { includeCancelled: true });
  const n = now.getTime();
  return {
    week: summarize(all, week.from, week.to, n),
    month: summarize(all, month.from, month.to, n),
    prevWeek: summarize(all, prevWeek.from, prevWeek.to, n),
    prevMonth: summarize(all, prevMonth.from, prevMonth.to, n),
  };
}
export type Summary = Awaited<ReturnType<typeof getSummary>>;

/** Upcoming blocks (Ρεπό & κλείσιμο ωρών), next 120 days. */
export async function getUpcomingBlocks(today: string): Promise<Block[]> {
  const list = await repo().listBlocks(utc(today), utc(addDays(today, 121)));
  return list.sort((a, b) => a.startAt.localeCompare(b.startAt));
}
