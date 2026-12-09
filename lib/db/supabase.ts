/**
 * Supabase repo. Uses the SERVICE ROLE key, server-only: RLS denies the
 * public (anon) role everything, so all access goes through this module.
 */
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Block, Booking, PushSub } from "../types";
import type { BookingStub, Repo } from "./repo";

type BookingRow = {
  id: string;
  barber_id: string;
  service_ids: string[];
  services: Booking["services"];
  start_at: string;
  end_at: string;
  blocked_until: string;
  total_price: number | string;
  total_duration: number;
  customer_first_name: string;
  customer_last_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  note: string | null;
  status: Booking["status"];
  group_id?: string | null;
  person_label?: string | null;
  cancel_token: string;
  cancelled_at: string | null;
  created_at: string;
};
type BlockRow = { id: string; barber_id: string | null; start_at: string; end_at: string; reason: string | null };

const toBooking = (r: BookingRow): Booking => ({
  id: r.id,
  barberId: r.barber_id,
  serviceIds: r.service_ids,
  services: r.services,
  startAt: new Date(r.start_at).toISOString(),
  endAt: new Date(r.end_at).toISOString(),
  blockedUntil: new Date(r.blocked_until).toISOString(),
  totalPrice: Number(r.total_price),
  totalDuration: r.total_duration,
  firstName: r.customer_first_name,
  lastName: r.customer_last_name,
  phone: r.customer_phone,
  email: r.customer_email,
  note: r.note,
  status: r.status,
  groupId: r.group_id ?? null,
  personLabel: r.person_label ?? null,
  cancelToken: r.cancel_token,
  cancelledAt: r.cancelled_at,
  createdAt: r.created_at,
});
const toBlock = (r: BlockRow): Block => ({
  id: r.id,
  barberId: r.barber_id,
  startAt: new Date(r.start_at).toISOString(),
  endAt: new Date(r.end_at).toISOString(),
  reason: r.reason,
});

let client: SupabaseClient | null = null;
const db = () =>
  (client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    // A stuck request must never hang a page or a button: fail after 8s.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }) },
  }));

function fail(op: string, error: { message: string }): never {
  throw new Error(`[supabase] ${op}: ${error.message}`);
}

/** Postgres error from the RPCs: over capacity, or the old one-chair constraints (before 0007). */
const isCapacity = (error: { code?: string; message?: string }) =>
  /WISP_CAPACITY/.test(error.message ?? "") || error.code === "23P01" || error.code === "23505";
const HOLDS = ["confirmed", "completed"];

/** Table not created yet (migration 0005 not run): treat as empty instead of crashing. */
const missingTable = (error: { code?: string } | null) => error?.code === "42P01" || error?.code === "PGRST205";

export const supabaseRepo: Repo = {
  mode: "supabase",
  async listBookings(from, to, opts) {
    let q = db().from("bookings").select("*").gte("start_at", from).lt("start_at", to).order("start_at");
    if (!opts?.includeCancelled) q = q.in("status", HOLDS);
    const { data, error } = await q;
    if (error) fail("listBookings", error);
    return (data as BookingRow[]).map(toBooking);
  },
  async listBookingStubs(from, to) {
    const { data, error } = await db().from("bookings").select("barber_id,start_at,status").gte("start_at", from).lt("start_at", to);
    if (error) fail("listBookingStubs", error);
    return (data as Pick<BookingRow, "barber_id" | "start_at" | "status">[]).map(
      (r): BookingStub => ({ barberId: r.barber_id, startAt: new Date(r.start_at).toISOString(), status: r.status }),
    );
  },
  async listBlocks(from, to) {
    const { data, error } = await db()
      .from("blocked_slots")
      .select("*")
      .lt("start_at", to)
      .gt("end_at", from)
      .order("start_at");
    if (error) fail("listBlocks", error);
    return (data as BlockRow[]).map(toBlock);
  },
  async insertGroup({ group, items, capacity, force }) {
    const { data, error } = await db().rpc("book_group", {
      p_group: group ? { contact_name: group.contactName, phone: group.phone, email: group.email } : null,
      p_items: items.map((b) => ({
        barber_id: b.barberId,
        service_ids: b.serviceIds,
        services: b.services,
        start_at: b.startAt,
        end_at: b.endAt,
        blocked_until: b.blockedUntil,
        total_price: b.totalPrice,
        total_duration: b.totalDuration,
        customer_first_name: b.firstName,
        customer_last_name: b.lastName,
        customer_phone: b.phone,
        customer_email: b.email,
        note: b.note,
        cancel_token: b.cancelToken,
        person_label: b.personLabel,
      })),
      p_capacity: capacity,
      p_force: force,
    });
    if (error && isCapacity(error)) return { ok: false, reason: "capacity" };
    if (error) fail("insertGroup", error);
    return { ok: true, bookings: (data as BookingRow[]).map(toBooking) };
  },
  async getBookingById(id) {
    const { data, error } = await db().from("bookings").select("*").eq("id", id).maybeSingle();
    if (error) fail("getBookingById", error);
    return data ? toBooking(data as BookingRow) : null;
  },
  async getBookingByToken(token) {
    const { data, error } = await db().from("bookings").select("*").eq("cancel_token", token).maybeSingle();
    if (error) fail("getBookingByToken", error);
    return data ? toBooking(data as BookingRow) : null;
  },
  async listGroup(groupId) {
    const { data, error } = await db().from("bookings").select("*").eq("group_id", groupId).order("start_at").order("created_at");
    if (error) fail("listGroup", error);
    return (data as BookingRow[]).map(toBooking);
  },
  async cancelBooking(id) {
    const { data, error } = await db()
      .from("bookings")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "confirmed")
      .select("*")
      .maybeSingle();
    if (error) fail("cancelBooking", error);
    return data ? toBooking(data as BookingRow) : null;
  },
  async cancelGroup(groupId) {
    const { data, error } = await db()
      .from("bookings")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
      .eq("group_id", groupId)
      .eq("status", "confirmed")
      .select("*");
    if (error) fail("cancelGroup", error);
    return (data as BookingRow[]).map(toBooking);
  },
  async setStatus(id, to, from) {
    const { data, error } = await db()
      .from("bookings")
      .update({ status: to, cancelled_at: to === "cancelled" ? new Date().toISOString() : null })
      .eq("id", id)
      .in("status", from)
      .select("*")
      .maybeSingle();
    if (error) fail("setStatus", error);
    return data ? toBooking(data as BookingRow) : null;
  },
  async moveBooking(id, barberId, startAt, endAt, capacity, force) {
    const { data, error } = await db().rpc("move_booking", {
      p_id: id,
      p_barber: barberId,
      p_start: startAt,
      p_end: endAt,
      p_capacity: capacity,
      p_force: force,
    });
    if (error && isCapacity(error)) return { ok: false, reason: "capacity" };
    if (error) fail("moveBooking", error);
    const row = (data as BookingRow[])[0];
    return row ? { ok: true, booking: toBooking(row) } : { ok: false, reason: "gone" };
  },
  async deleteBooking(id) {
    const { error } = await db().from("bookings").delete().eq("id", id);
    if (error) fail("deleteBooking", error);
  },
  async listCustomerBookings() {
    const { data, error } = await db()
      .from("bookings")
      .select("*")
      .not("customer_phone", "is", null)
      .order("start_at", { ascending: false })
      .limit(5000);
    if (error) fail("listCustomerBookings", error);
    return (data as BookingRow[]).map(toBooking);
  },
  async insertBlock(b) {
    const { data, error } = await db()
      .from("blocked_slots")
      .insert({ barber_id: b.barberId, start_at: b.startAt, end_at: b.endAt, reason: b.reason })
      .select("*")
      .single();
    if (error) fail("insertBlock", error);
    return toBlock(data as BlockRow);
  },
  async deleteBlock(id) {
    const { error } = await db().from("blocked_slots").delete().eq("id", id);
    if (error) fail("deleteBlock", error);
  },
  async isPhoneBlocked(phone) {
    const { data, error } = await db().from("blocked_customers").select("phone").eq("phone", phone).maybeSingle();
    if (missingTable(error)) return false;
    if (error) fail("isPhoneBlocked", error);
    return Boolean(data);
  },
  async listBlockedPhones() {
    const { data, error } = await db().from("blocked_customers").select("phone");
    if (missingTable(error)) return [];
    if (error) fail("listBlockedPhones", error);
    return (data as { phone: string }[]).map((r) => r.phone);
  },
  async setPhoneBlocked(phone, blocked) {
    const t = db().from("blocked_customers");
    const { error } = blocked ? await t.upsert({ phone }) : await t.delete().eq("phone", phone);
    if (error) fail("setPhoneBlocked", error);
  },
  async listPushSubs() {
    const { data, error } = await db().from("push_subscriptions").select("endpoint,p256dh,auth");
    if (missingTable(error)) return [];
    if (error) fail("listPushSubs", error);
    return data as PushSub[];
  },
  async savePushSub(s, userAgent) {
    const { error } = await db().from("push_subscriptions").upsert({ ...s, user_agent: userAgent?.slice(0, 300) ?? null });
    if (error) fail("savePushSub", error);
  },
  async deletePushSub(endpoint) {
    const { error } = await db().from("push_subscriptions").delete().eq("endpoint", endpoint);
    if (error && !missingTable(error)) fail("deletePushSub", error);
  },
  async getSettings() {
    const { data, error } = await db().from("shop_settings").select("data").eq("id", 1).maybeSingle();
    if (missingTable(error)) return null;
    if (error) fail("getSettings", error);
    return (data as { data: unknown } | null)?.data ?? null;
  },
  async saveSettings(data) {
    const { error } = await db().from("shop_settings").upsert({ id: 1, data, updated_at: new Date().toISOString() });
    if (error) fail("saveSettings", error);
  },
  async anonymizeBefore(before) {
    const { data, error } = await db().rpc("anonymize_bookings", { p_before: before });
    if (error) fail("anonymizeBefore", error);
    return Number(data) || 0;
  },
  async changeStamp() {
    const latest = (table: string, col: string) =>
      db().from(table).select(col).not(col, "is", null).order(col, { ascending: false }).limit(1).maybeSingle();
    const [a, b, c] = await Promise.all([
      latest("bookings", "created_at"),
      latest("bookings", "updated_at"),
      latest("blocked_slots", "created_at"),
    ]);
    for (const r of [a, b, c]) if (r.error) fail("changeStamp", r.error);
    const v = (r: typeof a, k: string) => (r.data as Record<string, string> | null)?.[k] ?? "";
    return `${v(a, "created_at")}|${v(b, "updated_at")}|${v(c, "created_at")}`;
  },
  async hitRateLimit(key, max, windowSec) {
    const { data, error } = await db().rpc("hit_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSec,
    });
    if (error) fail("hitRateLimit", error);
    return data === true;
  },
};

/** Cheapest possible round-trip, for /api/health. Throws with the real error. */
export async function pingSupabase(): Promise<void> {
  const { error } = await db().from("bookings").select("id", { head: true, count: "exact" }).limit(1);
  if (error) fail("ping", error);
}
