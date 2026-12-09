/**
 * Web push to the admin devices (PWA). Needs VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
 * (and optionally VAPID_SUBJECT). Without them, or before migration 0005, it is
 * a no-op. Never throws: a failed notification must not break a booking.
 */
import "server-only";
import webpush from "web-push";
import { repo } from "./db";
import { barberById } from "./barbers";
import { addDays, athensDay, athensTime, formatDayMed, todayAthens, weekdayOf, WEEKDAYS_LONG } from "./time";
import type { Booking } from "./types";

let configured: boolean | null = null;
function ready() {
  if (configured !== null) return configured;
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  configured = Boolean(pub && priv);
  if (configured) webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", pub!, priv!);
  return configured;
}

export const vapidPublicKey = () => process.env.VAPID_PUBLIC_KEY ?? null;

/** "Πέμπτη 10:30" within the coming week, else "24 Δεκ 2026 10:30"; "Σήμερα"/"Αύριο" for the next two days. */
export function whenLabel(b: Pick<Booking, "startAt">, now = new Date()) {
  const start = new Date(b.startAt);
  const day = athensDay(start), today = todayAthens(now);
  const label =
    day === today ? "Σήμερα" : day === addDays(today, 1) ? "Αύριο" : day > today && day < addDays(today, 7) ? WEEKDAYS_LONG[weekdayOf(day)] : formatDayMed(day);
  return `${label} ${athensTime(start)}`;
}

/** One booking or a whole group ("· 3 άτομα"). */
export function bookingPushText(group: Booking | Booking[], kind: "new" | "cancelled") {
  const all = Array.isArray(group) ? group : [group];
  const b = [...all].sort((x, y) => x.startAt.localeCompare(y.startAt))[0];
  const services = all.length > 1 ? `${all.length} άτομα` : b.services.map((s) => s.name).join(" + ");
  const barber = [...new Set(all.map((x) => barberById(x.barberId)?.name ?? ""))].join(", ");
  return {
    title: kind === "new" ? "Νέο ραντεβού" : "Ακύρωση ραντεβού",
    body: `${whenLabel(b)} · ${b.firstName} · ${services} · ${barber}`,
  };
}

export async function notifyAdmins(group: Booking | Booking[], kind: "new" | "cancelled") {
  const all = Array.isArray(group) ? group : [group];
  if (!all.length) return;
  const b = all[0];
  try {
    if (!ready()) return;
    const subs = await repo().listPushSubs();
    if (!subs.length) return;
    const { title, body } = bookingPushText(all, kind);
    const payload = JSON.stringify({
      title: `${title}: ${body.split(" · ")[0]}`,
      body,
      kind,
      url: `/admin?date=${athensDay(new Date(b.startAt))}`,
      tag: `booking-${b.id}-${kind}`,
    });
    await Promise.all(
      subs.map((s) =>
        webpush
          .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 6, urgency: "high" })
          .catch(async (e: { statusCode?: number }) => {
            // Gone / not found: the device unsubscribed or the app was removed.
            if (e.statusCode === 404 || e.statusCode === 410) await repo().deletePushSub(s.endpoint);
            else console.error("[push] send failed", e.statusCode ?? e);
          }),
      ),
    );
  } catch (e) {
    console.error("[push]", e);
  }
}
