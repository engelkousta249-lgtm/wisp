import { describe, expect, it } from "vitest";
import { daySlots, freePlaces, groupDay, inLabel, isDayOff, nextBooking, phaseOf } from "./admin-day";
import { BARBERS } from "./barbers";
import { athensToUtc, formatDayAdmin, formatDayMed, monthTitle, addMonths } from "./time";
import type { AdminBooking, Block } from "./types";

// 2026-12-08 is a Tuesday: the shop and Κώστας work 09:00–20:00.
const DAY = "2026-12-08";
const at = (t: string, day = DAY) => athensToUtc(day, t);
const kostas = BARBERS[0];

const booking = (from: string, to: string, extra: Partial<AdminBooking> = {}): AdminBooking => ({
  id: `${from}-${to}`,
  barberId: kostas.id,
  services: [{ id: "haircut", name: "Ανδρικό κούρεμα", price: 12, duration: 30 }],
  startAt: at(from).toISOString(),
  endAt: at(to).toISOString(),
  totalPrice: 12,
  firstName: "Γιώργος",
  lastName: null,
  phone: null,
  email: null,
  note: null,
  status: "confirmed",
  groupId: null,
  personLabel: null,
  createdAt: at("08:00").toISOString(),
  ...extra,
});

describe("greek date labels", () => {
  it("medium date", () => expect(formatDayMed(DAY)).toBe("8 Δεκ 2026"));
  it("admin day title", () => expect(formatDayAdmin(DAY)).toBe("Τρίτη 8 Δεκ"));
  it("month title", () => expect(monthTitle(DAY)).toBe("Δεκέμβριος 2026"));
  it("month arithmetic crosses the year", () => expect(addMonths(DAY, 1)).toBe("2027-01-01"));
});

describe("booking phases", () => {
  const b = booking("09:00", "09:30");
  it("upcoming before start", () => expect(phaseOf(b, at("08:59").getTime())).toBe("upcoming"));
  it("in progress during", () => expect(phaseOf(b, at("09:15").getTime())).toBe("now"));
  it("done once the end time passes (09:39 for 09:00–09:30)", () => expect(phaseOf(b, at("09:39").getTime())).toBe("done"));
  it("'Ήρθε' (completed) is done even before the end", () => expect(phaseOf({ ...b, status: "completed" }, at("09:10").getTime())).toBe("done"));
  it("no-show and cancelled keep their status", () => {
    expect(phaseOf({ ...b, status: "no_show" }, 0)).toBe("noshow");
    expect(phaseOf({ ...b, status: "cancelled" }, 0)).toBe("cancelled");
  });

  it("groups and revenue exclude cancelled and no-show", () => {
    const g = groupDay(
      [
        booking("09:00", "09:30"),
        booking("10:00", "10:30", { status: "no_show", totalPrice: 50 }),
        booking("11:00", "11:30", { status: "cancelled", totalPrice: 50 }),
        booking("12:00", "12:30", { totalPrice: 19 }),
      ],
      at("11:45").getTime(),
    );
    expect(g.done.map((b) => b.id)).toEqual(["10:00-10:30", "09:00-09:30"]);
    expect(g.active.map((b) => b.id)).toEqual(["12:00-12:30"]);
    expect(g.cancelled).toHaveLength(1);
    expect(g.revenue).toBe(12);
    expect(g.estimate).toBe(19);
  });
});

describe("notebook slots", () => {
  const barbers = BARBERS;
  const base = { date: DAY, blocks: [] as Block[], barbers };
  it("one line per 30′ slot, bookings grouped, (2/2) counted", () => {
    const list = [booking("10:00", "10:30", { id: "x" }), booking("10:00", "10:30", { id: "y" }), booking("10:00", "10:30", { id: "z", barberId: "barber-2" })];
    const lines = daySlots({ ...base, bookings: list, nowMs: at("08:00").getTime() });
    expect(lines[0].time).toBe("09:00");
    expect(lines.at(-1)!.time).toBe("19:30");
    const ten = lines.find((l) => l.time === "10:00")!;
    expect(ten.items.map((b) => b.id)).toEqual(["x", "y", "z"]);
    expect(ten.cells.kostas.used).toBe(2);
    expect(ten.cells["barber-2"].used).toBe(1);
  });
  it("ended slots drop off today; their bookings move to done", () => {
    const lines = daySlots({ ...base, bookings: [booking("09:00", "09:30")], nowMs: at("09:45").getTime() });
    expect(lines[0].time).toBe("09:30");
  });
  it("barber filter hides the other barber", () => {
    const list = [booking("10:00", "10:30", { id: "x" }), booking("10:00", "10:30", { id: "z", barberId: "barber-2" })];
    const ten = daySlots({ ...base, bookings: list, nowMs: 0, barberFilter: "barber-2" }).find((l) => l.time === "10:00")!;
    expect(ten.items.map((b) => b.id)).toEqual(["z"]);
    expect(Object.keys(ten.cells)).toEqual(["barber-2"]);
  });
  it("blocked slots are 'closed'", () => {
    const blocks: Block[] = [{ id: "b", barberId: null, startAt: at("14:00").toISOString(), endAt: at("15:00").toISOString(), reason: null }];
    const lines = daySlots({ ...base, blocks, bookings: [], nowMs: 0 });
    expect(lines.find((l) => l.time === "14:30")!.closed).toBe(true);
    expect(lines.find((l) => l.time === "15:00")!.closed).toBe(false);
  });
  it("free places = open future slots × 2 chairs − taken", () => {
    const lines = daySlots({ ...base, bookings: [booking("19:00", "19:30")], nowMs: at("18:40").getTime() });
    // 19:00 and 19:30 left (18:30 is still running), 2 barbers × 2 chairs, minus 1
    expect(freePlaces(lines, at("18:40").getTime())).toBe(4 + 4 + 4 - 1);
  });
  it("next booking and 'σε 25′'", () => {
    const n = nextBooking([booking("09:00", "09:30", { id: "a" }), booking("11:00", "11:30", { id: "b" })], at("10:35").getTime());
    expect(n!.id).toBe("b");
    expect(inLabel(at("11:00").getTime(), at("10:35").getTime())).toBe("σε 25′");
    expect(inLabel(at("12:10").getTime(), at("10:35").getTime())).toBe("σε 1 ώρα 35′");
  });
  it("day off: non-working day or whole-day block", () => {
    expect(isDayOff(kostas, "2026-12-07", [])).toBe(true);
    const block: Block = { id: "x", barberId: kostas.id, startAt: at("00:00").toISOString(), endAt: at("00:00", "2026-12-09").toISOString(), reason: null };
    expect(isDayOff(kostas, DAY, [block])).toBe(true);
    expect(isDayOff(kostas, DAY, [])).toBe(false);
  });
});
