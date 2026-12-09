/**
 * In-memory repo for local development without Supabase ("DEMO MODE").
 * Data lives on globalThis so it survives hot reloads, not server restarts.
 * Emulates the DB capacity check (book_group RPC) so it can be tested.
 */
import { randomUUID } from "node:crypto";
import type { Block, Booking, BookingStatus, PushSub } from "../types";
import { ANON_NAME, type Repo } from "./repo";
import { demoSeed } from "./demo-seed";

type Group = { id: string; contactName: string; phone: string | null; email: string | null; createdAt: string };
type Store = {
  bookings: Booking[];
  blocks: Block[];
  groups: Group[];
  hits: Map<string, number[]>;
  blockedPhones: Set<string>;
  subs: Map<string, PushSub>;
  settings: unknown;
  version: number;
};
const g = globalThis as unknown as { __wispStore?: Store };
const store: Store = (g.__wispStore ??= {
  ...(process.env.WISP_DEMO_SEED === "1" ? demoSeed() : { bookings: [], blocks: [], groups: [] }),
  hits: new Map(),
  blockedPhones: new Set(),
  subs: new Map(),
  settings: null,
  version: 0,
});

const holds = (s: BookingStatus) => s === "confirmed" || s === "completed";
const used = (barberId: string, startAt: string, exceptId?: string) =>
  store.bookings.filter((b) => b.id !== exceptId && b.barberId === barberId && b.startAt === startAt && holds(b.status)).length;
const touch = () => store.version++;
const byStart = (a: Booking, b: Booking) => a.startAt.localeCompare(b.startAt);

export const memoryRepo: Repo = {
  mode: "memory",
  async listBookings(from, to, opts) {
    const f = Date.parse(from), t = Date.parse(to);
    return store.bookings
      .filter((b) => opts?.includeCancelled || holds(b.status))
      .filter((b) => Date.parse(b.startAt) >= f && Date.parse(b.startAt) < t)
      .sort(byStart);
  },
  async listBookingStubs(from, to) {
    const all = await memoryRepo.listBookings(from, to, { includeCancelled: true });
    return all.map(({ barberId, startAt, status }) => ({ barberId, startAt, status }));
  },
  async listBlocks(from, to) {
    const f = Date.parse(from), t = Date.parse(to);
    return store.blocks.filter((b) => Date.parse(b.startAt) < t && Date.parse(b.endAt) > f);
  },
  async insertGroup({ group, items, capacity, force }) {
    // JS is single-threaded: check-then-insert below is atomic, like the RPC's lock.
    if (!force) {
      const want = new Map<string, number>();
      for (const it of items) want.set(`${it.barberId}|${it.startAt}`, (want.get(`${it.barberId}|${it.startAt}`) ?? 0) + 1);
      for (const [key, n] of want) {
        const [barberId, startAt] = key.split("|");
        if (used(barberId, startAt) + n > capacity) return { ok: false, reason: "capacity" };
      }
    }
    const now = new Date().toISOString();
    let groupId: string | null = null;
    if (group) {
      groupId = randomUUID();
      store.groups.push({ id: groupId, ...group, createdAt: now });
    }
    const bookings = items.map((it): Booking => ({ ...it, groupId, id: randomUUID(), status: "confirmed", cancelledAt: null, createdAt: now }));
    store.bookings.push(...bookings);
    touch();
    return { ok: true, bookings };
  },
  async getBookingById(id) {
    return store.bookings.find((b) => b.id === id) ?? null;
  },
  async getBookingByToken(token) {
    return store.bookings.find((b) => b.cancelToken === token) ?? null;
  },
  async listGroup(groupId) {
    return store.bookings.filter((b) => b.groupId === groupId).sort((a, b) => byStart(a, b) || a.createdAt.localeCompare(b.createdAt));
  },
  async cancelBooking(id) {
    const b = store.bookings.find((x) => x.id === id && x.status === "confirmed");
    if (!b) return null;
    b.status = "cancelled";
    b.cancelledAt = new Date().toISOString();
    touch();
    return b;
  },
  async cancelGroup(groupId) {
    const now = new Date().toISOString();
    const changed = store.bookings.filter((b) => b.groupId === groupId && b.status === "confirmed");
    for (const b of changed) {
      b.status = "cancelled";
      b.cancelledAt = now;
    }
    if (changed.length) touch();
    return changed;
  },
  async setStatus(id, to, from) {
    const b = store.bookings.find((x) => x.id === id && from.includes(x.status));
    if (!b) return null;
    b.status = to;
    b.cancelledAt = to === "cancelled" ? new Date().toISOString() : null;
    touch();
    return b;
  },
  async moveBooking(id, barberId, startAt, endAt, capacity, force) {
    const b = store.bookings.find((x) => x.id === id && x.status === "confirmed");
    if (!b) return { ok: false, reason: "gone" };
    if (!force && used(barberId, startAt, id) + 1 > capacity) return { ok: false, reason: "capacity" };
    Object.assign(b, { barberId, startAt, endAt, blockedUntil: endAt });
    touch();
    return { ok: true, booking: b };
  },
  async deleteBooking(id) {
    store.bookings = store.bookings.filter((b) => b.id !== id);
    touch();
  },
  async listCustomerBookings() {
    return store.bookings.filter((b) => b.phone).sort((a, b) => b.startAt.localeCompare(a.startAt));
  },
  async insertBlock(b) {
    const block = { ...b, id: randomUUID() };
    store.blocks.push(block);
    touch();
    return block;
  },
  async deleteBlock(id) {
    store.blocks = store.blocks.filter((b) => b.id !== id);
    touch();
  },
  async isPhoneBlocked(phone) {
    return store.blockedPhones.has(phone);
  },
  async listBlockedPhones() {
    return [...store.blockedPhones];
  },
  async setPhoneBlocked(phone, blocked) {
    if (blocked) store.blockedPhones.add(phone);
    else store.blockedPhones.delete(phone);
  },
  async listPushSubs() {
    return [...store.subs.values()];
  },
  async savePushSub(s) {
    store.subs.set(s.endpoint, s);
  },
  async deletePushSub(endpoint) {
    store.subs.delete(endpoint);
  },
  async getSettings() {
    return store.settings;
  },
  async saveSettings(data) {
    store.settings = data;
  },
  async anonymizeBefore(before) {
    const t = Date.parse(before);
    let n = 0;
    for (const b of store.bookings) {
      if (Date.parse(b.startAt) >= t || (b.firstName === ANON_NAME && !b.phone)) continue;
      Object.assign(b, { firstName: ANON_NAME, lastName: null, phone: null, email: null, note: null, personLabel: null });
      n++;
    }
    const live = new Set(store.bookings.filter((b) => Date.parse(b.startAt) >= t).map((b) => b.groupId));
    for (const gr of store.groups) if (!live.has(gr.id)) Object.assign(gr, { contactName: ANON_NAME, phone: null, email: null });
    if (n) touch();
    return n;
  },
  async changeStamp() {
    return String(store.version);
  },
  async hitRateLimit(key, max, windowSec) {
    const now = Date.now();
    const list = (store.hits.get(key) ?? []).filter((t) => now - t < windowSec * 1000);
    if (list.length >= max) {
      store.hits.set(key, list);
      return false;
    }
    list.push(now);
    store.hits.set(key, list);
    return true;
  },
};
