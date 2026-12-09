import { describe, expect, it } from "vitest";
import { allocate, partyTimes, slotGrid, dayLoad } from "./availability";
import { planText, seatsOf } from "./group";
import type { Barber } from "./barbers";
import type { HOURS as H } from "./config";
import { athensToUtc, athensTime, formatDayShort, upperGreek, weekdayOf } from "./time";
import { computeTotals } from "./services";

const hours: typeof H = {
  0: null,
  1: [{ open: "09:00", close: "12:00" }],
  2: [{ open: "09:00", close: "12:00" }],
  3: null, 4: null, 5: null, 6: null,
};
const barbers: Barber[] = [
  { id: "a", name: "A", role: "", specialty: "", photo: "", workDays: [1, 2] },
  { id: "b", name: "B", role: "", specialty: "", photo: "", workDays: [1], hours: { 1: [{ open: "10:00", close: "11:00" }] } },
];
// 2026-12-08 is a Tuesday (weekday 1)
const DAY = "2026-12-08";
const NOW = new Date("2026-12-01T00:00:00Z");
const base = { date: DAY, bookings: [], blocks: [], now: NOW, barbers, hours, closedDates: [] };
const iso = (t: string) => athensToUtc(DAY, t).toISOString();

describe("time helpers", () => {
  it("weekday is Monday-first", () => expect(weekdayOf(DAY)).toBe(1));
  it("Athens winter offset is +2", () => expect(iso("20:00")).toBe("2026-12-08T18:00:00.000Z"));
  it("Athens summer offset is +3", () => expect(athensToUtc("2026-07-01", "20:00").toISOString()).toBe("2026-07-01T17:00:00.000Z"));
  it("round-trips", () => expect(athensTime(new Date(iso("09:15")))).toBe("09:15"));
  it("formats the summary date", () => expect(formatDayShort(DAY)).toBe("Τρί 8 Δεκ"));
  it("uppercases Greek without accents", () => expect(upperGreek("Κώστας")).toBe("ΚΩΣΤΑΣ"));
});

const grid = (extra: Partial<Parameters<typeof slotGrid>[0]> = {}) => slotGrid({ ...base, ...extra });
const busy = (barberId: string, t: string, n = 1) => Array.from({ length: n }, () => ({ barberId, startAt: iso(t), status: "confirmed" as const }));
const times = (rows: { time: string }[]) => rows.map((r) => r.time);

describe("slot grid (30′ slots, 2 chairs per barber)", () => {
  it("30′ slots inside hours: 09:00–12:00 → 6 slots", () => {
    expect(times(grid())).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
  });
  it("intersects barber hours with shop hours", () => {
    const g = grid();
    expect(g.filter((r) => r.barbers.b).map((r) => r.time)).toEqual(["10:00", "10:30"]);
  });
  it("closed day / non-working day / closed date → nothing", () => {
    expect(grid({ date: "2026-12-10" })).toEqual([]);
    expect(grid({ date: "2026-12-09" }).every((r) => !r.barbers.b)).toBe(true);
    expect(grid({ closedDates: [DAY] })).toEqual([]);
  });
  it("one booking takes ONE slot, whatever the services; slot stays open at 1/2", () => {
    const g = grid({ bookings: busy("a", "10:00") });
    const r = g.find((x) => x.time === "10:00")!.barbers.a;
    expect(r).toMatchObject({ used: 1, free: 1, open: true });
    expect(g.find((x) => x.time === "10:30")!.barbers.a.used).toBe(0);
  });
  it("2/2 is full; cancelled and no-show free the chair", () => {
    expect(grid({ bookings: busy("a", "10:00", 2) }).find((x) => x.time === "10:00")!.barbers.a.free).toBe(0);
    const freed = [...busy("a", "10:00"), { barberId: "a", startAt: iso("10:00"), status: "cancelled" as const }, { barberId: "a", startAt: iso("10:00"), status: "no_show" as const }];
    expect(grid({ bookings: freed }).find((x) => x.time === "10:00")!.barbers.a.free).toBe(1);
  });
  it("completed still holds the chair", () => {
    const b = [{ barberId: "a", startAt: iso("10:00"), status: "completed" as const }, ...busy("a", "10:00")];
    expect(grid({ bookings: b }).find((x) => x.time === "10:00")!.barbers.a.free).toBe(0);
  });
  it("capacity comes from config but can be changed", () => {
    expect(grid({ capacity: 3, bookings: busy("a", "10:00", 2) }).find((x) => x.time === "10:00")!.barbers.a.free).toBe(1);
  });
  it("shop-wide and barber blocks close slots", () => {
    const shop = [{ barberId: null, startAt: iso("09:00"), endAt: iso("10:00") }];
    const g = grid({ blocks: shop });
    expect(g.find((x) => x.time === "09:30")!.barbers.a).toMatchObject({ blocked: true, free: 0 });
    expect(g.find((x) => x.time === "10:00")!.barbers.a.free).toBe(2);
    const own = [{ barberId: "b", startAt: iso("09:00"), endAt: iso("12:00") }];
    expect(grid({ blocks: own }).find((x) => x.time === "10:00")!.barbers.a.free).toBe(2);
  });
  it("minimum lead time", () => {
    const g = grid({ now: new Date(iso("09:40")) });
    expect(g.filter((r) => r.barbers.a.open).map((r) => r.time)[0]).toBe("10:30"); // 09:40 + 30′ = 10:10
  });
});

describe("one person", () => {
  it("'any' goes to the barber with more free chairs, then the one with fewer bookings", () => {
    const g = grid({ bookings: busy("a", "10:00") });
    expect(allocate(g, "10:00", 1, "any")).toEqual([{ time: "10:00", barberId: "b", count: 1 }]);
    const g2 = grid();
    expect(allocate(g2, "10:00", 1, "any", { a: 3, b: 5 })).toEqual([{ time: "10:00", barberId: "a", count: 1 }]);
  });
  it("visible until 2/2", () => {
    expect(times(partyTimes(grid({ bookings: busy("a", "09:00") }), 1, "a"))).toContain("09:00");
    expect(times(partyTimes(grid({ bookings: busy("a", "09:00", 2) }), 1, "a"))).not.toContain("09:00");
  });
  it("'left' says how many places remain", () => {
    const t = partyTimes(grid({ bookings: busy("a", "10:00") }), 1, "any");
    expect(t.find((x) => x.time === "10:00")!.left).toBe(3); // a 1 + b 2
  });
});

describe("groups", () => {
  it("3 people with a chosen barber: 2 in his slot, 1 in his next slot", () => {
    expect(allocate(grid(), "09:00", 3, "a")).toEqual([
      { time: "09:00", barberId: "a", count: 2 },
      { time: "09:30", barberId: "a", count: 1 },
    ]);
  });
  it("chosen barber with 1 free: 1 now, 2 in the next slot", () => {
    expect(allocate(grid({ bookings: busy("a", "09:00") }), "09:00", 3, "a")).toEqual([
      { time: "09:00", barberId: "a", count: 1 },
      { time: "09:30", barberId: "a", count: 2 },
    ]);
  });
  it("'any': same slot across barbers first (2 a + 1 b at 10:00)", () => {
    expect(allocate(grid(), "10:00", 3, "any")).toEqual([
      { time: "10:00", barberId: "a", count: 2 },
      { time: "10:00", barberId: "b", count: 1 },
    ]);
  });
  it("'any' falls back to consecutive slots when one slot isn't enough", () => {
    expect(allocate(grid(), "09:00", 3, "any")).toEqual([
      { time: "09:00", barberId: "a", count: 2 },
      { time: "09:30", barberId: "a", count: 1 },
    ]);
  });
  it("never non-consecutive: a full slot in the middle refuses the time", () => {
    const g = grid({ bookings: busy("a", "09:30", 2) });
    expect(allocate(g, "09:00", 3, "a")).toBeNull();
    expect(times(partyTimes(g, 3, "a"))).not.toContain("09:00");
  });
  it("no slot after closing → refused", () => {
    expect(allocate(grid(), "11:30", 3, "a")).toBeNull();
    expect(times(partyTimes(grid(), 3, "a")).at(-1)).toBe("11:00");
  });
  it("a block breaks the run", () => {
    const g = grid({ blocks: [{ barberId: "a", startAt: iso("09:30"), endAt: iso("10:00") }] });
    expect(allocate(g, "09:00", 3, "a")).toBeNull();
    expect(allocate(g, "09:00", 2, "a")).toEqual([{ time: "09:00", barberId: "a", count: 2 }]);
  });
  it("4 people 'any' at 10:00: a 2 + b 2", () => {
    expect(allocate(grid(), "10:00", 4, "any")).toEqual([
      { time: "10:00", barberId: "a", count: 2 },
      { time: "10:00", barberId: "b", count: 2 },
    ]);
  });
  it("seats: person 1 gets the first chair", () => {
    const plan = allocate(grid(), "09:00", 3, "a")!;
    expect(seatsOf(plan).map((x) => x.time)).toEqual(["09:00", "09:00", "09:30"]);
  });
  it("day load counts chairs held", () => {
    expect(dayLoad([...busy("a", "09:00", 2), { barberId: "b", startAt: iso("09:00"), status: "cancelled" }])).toEqual({ a: 2 });
  });
});

describe("plan text", () => {
  const name = (id: string) => ({ a: "Κώστας", b: "Μάνος" })[id] ?? id;
  it("everyone together", () => {
    expect(planText([{ time: "09:00", barberId: "a", count: 2 }], name)).toBe("Ελάτε και οι δύο στις 09:00 · Κώστας");
  });
  it("one person", () => expect(planText([{ time: "09:00", barberId: "a", count: 1 }], name)).toBe("09:00 · Κώστας"));
  it("split over two slots", () => {
    expect(
      planText([{ time: "09:00", barberId: "a", count: 2 }, { time: "09:30", barberId: "a", count: 1 }], name),
    ).toBe("09:00 · 2 άτομα (Κώστας) — 09:30 · 1 άτομο (Κώστας)");
  });
  it("same slot, two barbers", () => {
    expect(planText([{ time: "10:00", barberId: "a", count: 2 }, { time: "10:00", barberId: "b", count: 1 }], name)).toBe(
      "Ελάτε και οι 3 στις 10:00 · Κώστας (2), Μάνος (1)",
    );
  });
});

describe("computeTotals", () => {
  it("sums price and duration", () => {
    expect(computeTotals(["haircut", "beard"])).toMatchObject({ price: 19, duration: 45 });
  });
  it("uses price overrides from settings", () => {
    const services = [{ id: "haircut", name: "x", short: "x", price: 15, duration: 30 }];
    expect(computeTotals(["haircut"], services).price).toBe(15);
  });
  it("ignores unknown and removed ids", () => expect(computeTotals(["nope", "wax", "brows"]).price).toBe(0));
});
