/**
 * Local demo data for the in-memory store (WISP_DEMO_SEED=1, never with Supabase):
 * lets the admin panel be tried and screenshotted without touching real bookings.
 * Today has a full 2/2 slot for Κώστας, a 1/2 slot for Μάνος and a group of 3.
 */
import { randomUUID } from "node:crypto";
import { SERVICES } from "../services";
import { addDays, athensToUtc, todayAthens } from "../time";
import type { Block, Booking } from "../types";

type Row = [
  dayOffset: number,
  time: string,
  barber: string,
  first: string,
  phone: string | null,
  services: string[],
  status?: Booking["status"],
  note?: string,
  group?: string,
];

const K = "kostas";
const M = "barber-2";

const ROWS: Row[] = [
  // ── today
  [0, "09:00", K, "Νίκος", "6944123456", ["haircut"], "completed"],
  [0, "09:00", M, "Χρήστος", "6944123457", ["haircut-beard"]],
  [0, "09:30", K, "Πέτρος", "6955000222", ["fade"], "no_show"],
  [0, "10:00", K, "Γιώργος", "6977000111", ["haircut-beard"]],
  [0, "11:00", K, "Στέλιος", "6900000123", ["haircut"]],
  [0, "12:00", K, "Αντώνης", "6933000333", ["fade"]],
  [0, "12:00", K, "Μιχάλης", "6988000444", ["haircut"], "confirmed", "Λίγο πιο κοντά στα πλάγια"],
  [0, "12:00", M, "Λευτέρης", "6955000223", ["head-shave"]],
  [0, "13:00", K, "Βασίλης", "6900000999", ["haircut"], "confirmed", undefined, "g1"],
  [0, "13:00", K, "Βασίλης", "6900000999", ["kids"], "confirmed", undefined, "g1"],
  [0, "13:30", K, "Βασίλης", "6900000999", ["kids"], "confirmed", undefined, "g1"],
  [0, "15:00", M, "Άρης", "6900000666", ["haircut"]],
  [0, "16:30", K, "Δημήτρης", "6911000555", ["haircut"], "cancelled"],
  [0, "17:00", M, "Σπύρος", "6900001000", ["beard"]],
  [0, "18:30", K, "Τάσος", null, ["haircut"]],
  // ── tomorrow
  [1, "09:00", K, "Νίκος", "6944123456", ["beard"]],
  [1, "09:00", K, "Γιάννης", "6900000777", ["haircut-beard"]],
  [1, "09:00", M, "Μάριος", "6900000888", ["fade"]],
  [1, "10:30", K, "Παύλος", "6900002222", ["haircut"], "confirmed", undefined, "g2"],
  [1, "10:30", M, "Παύλος", "6900002222", ["kids"], "confirmed", undefined, "g2"],
  [1, "12:00", M, "Ηλίας", "6900003333", ["haircut"]],
  [1, "17:30", K, "Χάρης", "6900004444", ["fade"], "confirmed", "Θα αργήσει 5′"],
  // ── coming days
  [2, "10:00", K, "Βασίλης", "6900000999", ["haircut"]],
  [2, "12:00", M, "Σπύρος", "6900001000", ["haircut"]],
  [4, "11:00", K, "Τάσος", "6900001100", ["haircut"]],
  [8, "10:00", K, "Μιχάλης", "6988000444", ["haircut"]],
  // ── history
  [-7, "10:00", K, "Γιώργος", "6977000111", ["haircut-beard"], "completed"],
  [-14, "10:00", K, "Γιώργος", "6977000111", ["haircut"], "completed"],
  [-21, "12:00", M, "Γιώργος", "6977000111", ["haircut-beard"], "completed"],
  [-6, "16:00", K, "Πέτρος", "6955000222", ["fade"], "no_show"],
  [-5, "09:00", K, "Νίκος", "6944123456", ["haircut"], "completed"],
  [-3, "11:00", M, "Αντώνης", "6933000333", ["fade"], "completed"],
  [-2, "10:00", K, "Ηλίας", "6900003333", ["haircut"], "completed"],
  [-2, "10:00", M, "Χάρης", "6900004444", ["beard"], "completed"],
];

export type DemoGroup = { id: string; contactName: string; phone: string | null; email: string | null; createdAt: string };

export function demoSeed(): { bookings: Booking[]; blocks: Block[]; groups: DemoGroup[] } {
  const today = todayAthens();
  const groupIds = new Map<string, string>();
  const seat = new Map<string, number>();
  const groups: DemoGroup[] = [];
  const bookings = ROWS.map(([off, time, barberId, firstName, phone, ids, status = "confirmed", note, gkey]) => {
    const items = ids.map((id) => SERVICES.find((s) => s.id === id)!);
    const start = athensToUtc(addDays(today, off), time);
    const end = new Date(start.getTime() + 30 * 60_000);
    let groupId: string | null = null;
    let personLabel: string | null = null;
    if (gkey) {
      if (!groupIds.has(gkey)) {
        groupIds.set(gkey, randomUUID());
        groups.push({ id: groupIds.get(gkey)!, contactName: firstName, phone, email: null, createdAt: new Date().toISOString() });
      }
      groupId = groupIds.get(gkey)!;
      const n = (seat.get(gkey) ?? 0) + 1;
      seat.set(gkey, n);
      personLabel = `Άτομο ${n}`;
    }
    return {
      id: randomUUID(),
      barberId,
      serviceIds: ids,
      services: items.map((s) => ({ id: s.id, name: s.name, price: s.price, duration: s.duration })),
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      blockedUntil: end.toISOString(),
      totalPrice: items.reduce((s, x) => s + x.price, 0),
      totalDuration: items.reduce((s, x) => s + x.duration, 0),
      firstName,
      lastName: null,
      phone,
      email: null,
      note: note ?? null,
      status,
      groupId,
      personLabel,
      cancelToken: randomUUID(),
      cancelledAt: status === "cancelled" ? new Date().toISOString() : null,
      createdAt: new Date(start.getTime() - 86_400_000).toISOString(),
    } satisfies Booking;
  });
  const blocks: Block[] = [
    { id: randomUUID(), barberId: M, startAt: athensToUtc(today, "14:00").toISOString(), endAt: athensToUtc(today, "15:00").toISOString(), reason: "Διάλειμμα" },
    { id: randomUUID(), barberId: M, startAt: athensToUtc(addDays(today, 3), "00:00").toISOString(), endAt: athensToUtc(addDays(today, 4), "00:00").toISOString(), reason: "Ρεπό" },
  ];
  return { bookings, blocks, groups };
}
