"use server";

import { after } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { repo } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { toAdminBooking } from "@/lib/admin-data";
import { sendCancellationEmails } from "@/lib/email";
import { notifyAdmins } from "@/lib/push";
import { ADMIN_COOKIE, ADMIN_TTL_SEC, adminPassword, clientIp, createAdminToken, ipKey, safeEqual } from "@/lib/security";
import { athensToUtc, addDays, isValidDay } from "@/lib/time";
import { BARBERS, barberById } from "@/lib/barbers";
import { SERVICES } from "@/lib/services";
import { MAX_PARTY_SIZE } from "@/lib/config";
import { createGroupBooking, moveBookingTo } from "@/lib/booking";
import { SETTINGS_TAG } from "@/lib/settings";
import { normalizeSettings } from "@/lib/shop-settings";
import { ANY_GREEK_PHONE, normalizePhone } from "@/lib/phone";
import type { AdminBooking, Block } from "@/lib/types";


const dbError = "Πρόβλημα σύνδεσης με τη βάση. Δοκίμασε ξανά.";
const migrationHint = (e: unknown) =>
  /violates check constraint|null value|relation .* does not exist|Could not find the table/i.test(String(e))
    ? " (Τρέξε το migration 0006 στο Supabase.)"
    : "";

// ─── Session ────────────────────────────────────────────────────────────

export type LoginResult = { ok: true } | { ok: false; error: string } | null;

/**
 * Returns instead of redirecting: the client navigates itself, so the button
 * is released at once (a redirect here used to render the whole panel inside
 * this request, keeping "…" on screen until it finished).
 */
export async function login(_prev: LoginResult, formData: FormData): Promise<LoginResult> {
  const expected = adminPassword();
  if (!expected) return { ok: false, error: "Δεν έχει οριστεί ADMIN_PASSWORD." };
  const ip = clientIp(await headers());
  let allowed = true;
  try {
    allowed = await repo().hitRateLimit(await ipKey("login", ip), 8, 900);
  } catch (e) {
    // DB down must not lock the owner out: the password check still applies.
    console.error("[admin] login rate limit", e);
  }
  if (!allowed) return { ok: false, error: "Πολλές προσπάθειες. Δοκίμασε σε 15 λεπτά." };
  if (!safeEqual(String(formData.get("password") ?? ""), expected)) return { ok: false, error: "Λάθος κωδικός." };
  (await cookies()).set(ADMIN_COOKIE, await createAdminToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_TTL_SEC,
  });
  return { ok: true };
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

// ─── Booking status ─────────────────────────────────────────────────────

export type MutResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function cancelBookingAdmin(id: string, notify: boolean): Promise<MutResult<AdminBooking>> {
  await requireAdmin();
  try {
    const b = await repo().cancelBooking(id);
    if (!b) return { ok: false, error: "Το ραντεβού έχει ήδη αλλάξει. Ανανέωσε." };
    after(async () => {
      await Promise.all([notify && b.email ? sendCancellationEmails(b, "shop") : null, notifyAdmins(b, "cancelled")]);
    });
    return { ok: true, data: toAdminBooking(b) };
  } catch (e) {
    console.error("[admin] cancel", e);
    return { ok: false, error: dbError };
  }
}

/** Cancels every confirmed person of a group (the customer's link does the same). */
export async function cancelGroupAdmin(groupId: string, notify: boolean): Promise<MutResult<AdminBooking[]>> {
  await requireAdmin();
  try {
    const list = await repo().cancelGroup(groupId);
    if (!list.length) return { ok: false, error: "Το ραντεβού έχει ήδη αλλάξει. Ανανέωσε." };
    after(async () => {
      await Promise.all([notify && list.some((b) => b.email) ? sendCancellationEmails(list, "shop") : null, notifyAdmins(list, "cancelled")]);
    });
    return { ok: true, data: list.map(toAdminBooking) };
  } catch (e) {
    console.error("[admin] cancel group", e);
    return { ok: false, error: dbError };
  }
}

const FROM: Record<"completed" | "no_show" | "confirmed", ("confirmed" | "completed" | "no_show")[]> = {
  completed: ["confirmed", "no_show"],
  no_show: ["confirmed", "completed"],
  confirmed: ["completed", "no_show"],
};

/** "Ήρθε ✓" (completed), "Δεν ήρθε" (no_show), or back to confirmed (undo). */
export async function setStatusAdmin(id: string, to: "completed" | "no_show" | "confirmed"): Promise<MutResult<AdminBooking>> {
  await requireAdmin();
  if (!(to in FROM)) return { ok: false, error: "Μη έγκυρη κατάσταση." };
  try {
    const b = await repo().setStatus(id, to, FROM[to]);
    if (!b) return { ok: false, error: "Το ραντεβού έχει ήδη αλλάξει. Ανανέωσε." };
    return { ok: true, data: toAdminBooking(b) };
  } catch (e) {
    console.error("[admin] status", e);
    return { ok: false, error: dbError + migrationHint(e) };
  }
}

const hhmmRe = /^([01]\d|2[0-3]):[0-5]\d$/;

export type MoveResult = { ok: true; data: AdminBooking } | { ok: false; error: string; full?: boolean };

/** "Αλλαγή ώρας". A full slot returns full=true: ask, then repeat with force. */
export async function moveBookingAdmin(id: string, date: string, time: string, barberId: string, force = false): Promise<MoveResult> {
  await requireAdmin();
  if (!isValidDay(date) || !hhmmRe.test(time) || !barberById(barberId)) return { ok: false, error: "Μη έγκυρη ώρα." };
  try {
    const res = await moveBookingTo(id, date, time, barberId, force);
    if (!res.ok) return res.reason === "capacity" ? { ok: false, error: "Η ώρα είναι γεμάτη (2/2).", full: true } : { ok: false, error: "Το ραντεβού έχει ήδη αλλάξει. Ανανέωσε." };
    return { ok: true, data: toAdminBooking(res.booking) };
  } catch (e) {
    console.error("[admin] move", e);
    return { ok: false, error: dbError + migrationHint(e) };
  }
}

/** Permanent delete (asked twice in the UI). Cancelling is the normal way. */
export async function deleteBookingAdmin(id: string): Promise<MutResult<null>> {
  await requireAdmin();
  try {
    await repo().deleteBooking(id);
    return { ok: true, data: null };
  } catch (e) {
    console.error("[admin] delete", e);
    return { ok: false, error: dbError };
  }
}

// ─── Blocks (time off) ──────────────────────────────────────────────────

const hhmm = hhmmRe;
const blockSchema = z
  .object({
    barber: z.enum(["all", ...BARBERS.map((b) => b.id)] as [string, ...string[]]),
    date: z.string().refine(isValidDay),
    toDate: z.string().refine(isValidDay),
    allDay: z.boolean(),
    from: z.string().regex(hhmm),
    to: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/),
    reason: z.string().trim().max(120),
  })
  .refine((v) => v.toDate >= v.date && v.toDate <= addDays(v.date, 61), "Μη έγκυρες ημερομηνίες")
  .refine((v) => v.allDay || v.to > v.from, "Η ώρα λήξης πρέπει να είναι μετά την έναρξη");

export async function createBlockAdmin(input: unknown): Promise<MutResult<Block[]>> {
  await requireAdmin();
  const p = blockSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Έλεγξε τα στοιχεία." };
  const v = p.data;
  try {
    // One block per day keeps day views simple and lets single days be removed.
    const rows: Omit<Block, "id">[] = [];
    for (let d = v.date; d <= v.toDate; d = addDays(d, 1)) {
      const end = v.allDay || v.to === "24:00" ? athensToUtc(addDays(d, 1), "00:00") : athensToUtc(d, v.to);
      rows.push({
        barberId: v.barber === "all" ? null : v.barber,
        startAt: athensToUtc(d, v.allDay ? "00:00" : v.from).toISOString(),
        endAt: end.toISOString(),
        reason: v.reason || null,
      });
    }
    const created = await Promise.all(rows.map((r) => repo().insertBlock(r)));
    return { ok: true, data: created };
  } catch (e) {
    console.error("[admin] block", e);
    return { ok: false, error: dbError };
  }
}

export async function deleteBlockAdmin(id: string): Promise<MutResult<null>> {
  await requireAdmin();
  try {
    await repo().deleteBlock(id);
    return { ok: true, data: null };
  } catch (e) {
    console.error("[admin] delete block", e);
    return { ok: false, error: dbError };
  }
}

// ─── Bookings made by the shop (walk-ins / phone) ─────────────────────────

const adminBookingSchema = z.object({
  date: z.string().refine(isValidDay),
  time: z.string().regex(hhmm),
  barberId: z.enum(["any", ...BARBERS.map((b) => b.id)] as [string, ...string[]]),
  serviceIds: z.array(z.enum(SERVICES.map((s) => s.id) as [string, ...string[]])).min(1, "Διάλεξε υπηρεσία").max(6),
  /** Same services for everyone in the party. */
  party: z.number().int().min(1).max(MAX_PARTY_SIZE).default(1),
  /** Admin confirmed "Η ώρα είναι γεμάτη (2/2). Να μπει κι άλλος;". */
  force: z.boolean().default(false),
  firstName: z.string().trim().min(1, "Γράψε όνομα").max(40),
  // Optional: validated only when filled.
  phone: z
    .string()
    .default("")
    .transform(normalizePhone)
    .refine((v) => v === "" || ANY_GREEK_PHONE.test(v), "Τηλέφωνο 10 ψηφίων (69… ή 2…)"),
  note: z.string().trim().max(300).default(""),
});

export type AdminBookingResult =
  | { ok: true; bookings: AdminBooking[] }
  | { ok: false; error: string; full?: boolean; fieldErrors?: Record<string, string[] | undefined> };

export async function createBookingAdmin(input: unknown): Promise<AdminBookingResult> {
  await requireAdmin();
  const parsed = adminBookingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Έλεγξε τα στοιχεία.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const d = parsed.data;
  try {
    const res = await createGroupBooking(
      {
        date: d.date,
        time: d.time,
        barberId: d.barberId,
        people: Array.from({ length: d.party }, () => ({ serviceIds: d.serviceIds, name: null })),
        firstName: d.firstName,
        lastName: null,
        phone: d.phone || null,
        email: null,
        note: d.note || null,
      },
      new Date(),
      { admin: true, force: d.force },
    );
    if (!res.ok) {
      if (res.error === "full") return { ok: false, full: true, error: `Η ώρα είναι γεμάτη (2/2). Να μπει κι άλλος;` };
      return { ok: false, error: res.error === "unavailable" ? `Η ώρα ${d.time} δεν είναι πια ελεύθερη. Διάλεξε άλλη.` : "Μη έγκυρη ημερομηνία." };
    }
    after(() => notifyAdmins(res.bookings, "new"));
    return { ok: true, bookings: res.bookings.map(toAdminBooking) };
  } catch (e) {
    console.error("[admin] createBookingAdmin", e);
    return { ok: false, error: dbError + migrationHint(e) };
  }
}

// ─── Customers ──────────────────────────────────────────────────────────

export async function setCustomerBlocked(phone: string, blocked: boolean): Promise<MutResult<null>> {
  await requireAdmin();
  if (!ANY_GREEK_PHONE.test(phone)) return { ok: false, error: "Μη έγκυρο τηλέφωνο." };
  try {
    await repo().setPhoneBlocked(phone, blocked);
    return { ok: true, data: null };
  } catch (e) {
    console.error("[admin] block customer", e);
    return { ok: false, error: dbError + migrationHint(e) };
  }
}

// ─── Push subscriptions ─────────────────────────────────────────────────

const subSchema = z.object({
  endpoint: z.url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});

export async function savePushSubscription(input: unknown): Promise<MutResult<null>> {
  await requireAdmin();
  const p = subSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Μη έγκυρη συνδρομή." };
  try {
    const ua = (await headers()).get("user-agent");
    await repo().savePushSub({ endpoint: p.data.endpoint, p256dh: p.data.keys.p256dh, auth: p.data.keys.auth }, ua);
    return { ok: true, data: null };
  } catch (e) {
    console.error("[admin] push subscribe", e);
    return { ok: false, error: dbError + migrationHint(e) };
  }
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  await requireAdmin();
  await repo().deletePushSub(endpoint).catch(() => {});
}

// ─── Shop settings ──────────────────────────────────────────────────────

/** Hours, barber work days, prices. Refreshes the public page at once. */
export async function saveSettingsAdmin(input: unknown): Promise<MutResult<null>> {
  await requireAdmin();
  try {
    await repo().saveSettings(normalizeSettings(input));
    revalidateTag(SETTINGS_TAG);
    revalidatePath("/");
    return { ok: true, data: null };
  } catch (e) {
    console.error("[admin] settings", e);
    return { ok: false, error: dbError + migrationHint(e) };
  }
}
