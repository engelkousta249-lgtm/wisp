/**
 * Transactional email via Resend + React Email. Without RESEND_API_KEY the
 * messages are logged to the terminal (local dev). Failures never break a
 * booking: they are logged and swallowed.
 */
import "server-only";
import { Resend } from "resend";
import type { ReactElement } from "react";
import { CONTACT, SITE, mapsDirectionsUrl } from "./config";
import { formatPrice } from "./services";
import { athensDay, athensTime, formatDayLong } from "./time";
import { barberName } from "./booking";
import { planOf, planText } from "./group";
import type { Booking } from "./types";
import type { EmailBooking } from "@/emails/types";
import ShopNewBooking from "@/emails/ShopNewBooking";
import CustomerConfirmation from "@/emails/CustomerConfirmation";
import BookingCancelled from "@/emails/BookingCancelled";

const shopEmail = () => process.env.SHOP_EMAIL || CONTACT.email;
const from = () => process.env.RESEND_FROM || "WISP <onboarding@resend.dev>";

/** Person 1 of a group carries the email and the note. */
const contactOf = (all: Booking[]) => all.find((x) => x.personLabel === "Άτομο 1") ?? all.find((x) => x.email) ?? all[0];

/** One model for a whole booking: a single person or every person of a group (contact first). */
export function toEmailModel(group: Booking | Booking[]): EmailBooking {
  const all = Array.isArray(group) ? group : [group];
  const b = contactOf(all);
  const first = [...all].sort((x, y) => x.startAt.localeCompare(y.startAt))[0];
  const start = new Date(first.startAt);
  const party = all.length;
  const barbers = [...new Set(all.map((x) => barberName(x.barberId)))];
  return {
    firstName: b.firstName,
    lastName: b.lastName && b.lastName !== "—" ? b.lastName : "",
    phone: b.phone ? b.phone.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3") : "—",
    phoneTel: b.phone ? `+30${b.phone}` : "",
    email: b.email,
    note: b.note,
    dayLabel: formatDayLong(athensDay(start)),
    time: athensTime(start),
    barber: barbers.join(", "),
    plan: party > 1 ? planText(planOf(all), barberName) : null,
    party,
    services: all.flatMap((x) =>
      x.services.map((s) => ({ name: party > 1 ? `${x.personLabel ?? ""} · ${s.name}` : s.name, price: formatPrice(s.price) })),
    ),
    total: formatPrice(all.reduce((sum, x) => sum + x.totalPrice, 0)),
    cancelUrl: `${SITE.url}/akyrosi/${b.cancelToken}`,
    icsUrl: `${SITE.url}/api/ics/${b.cancelToken}`,
    mapUrl: mapsDirectionsUrl,
    adminUrl: `${SITE.url}/admin?date=${athensDay(start)}`,
    siteUrl: SITE.url,
    address: `${CONTACT.addressLine}, ${CONTACT.postalCode} ${CONTACT.city}`,
    shopPhone: CONTACT.phoneLandline.display,
    shopPhoneTel: CONTACT.phoneLandline.tel,
  };
}

async function send(to: string, subject: string, react: ReactElement, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`✉ [email skipped: no RESEND_API_KEY] to=${to} subject="${subject}"`);
    return;
  }
  try {
    const { error } = await new Resend(key).emails.send({ from: from(), to, subject, react, replyTo });
    if (error) console.error("[resend]", error);
  } catch (e) {
    console.error("[resend] send failed", e);
  }
}

export async function sendBookingEmails(group: Booking[]) {
  const m = toEmailModel(group);
  const b = contactOf(group);
  await Promise.all([
    send(
      shopEmail(),
      `Νέο ραντεβού${m.party > 1 ? ` (${m.party} άτομα)` : ""} · ${m.dayLabel} ${m.time} · ${m.firstName} ${m.lastName}`,
      ShopNewBooking({ b: m }),
      b.email ?? undefined,
    ),
    b.email &&
      send(b.email, `Επιβεβαίωση ραντεβού · ${m.dayLabel} ${m.time}`, CustomerConfirmation({ b: m }), shopEmail()),
  ]);
}

export async function sendCancellationEmails(group: Booking | Booking[], by: "customer" | "shop") {
  const m = toEmailModel(group);
  const b = contactOf(Array.isArray(group) ? group : [group]);
  await Promise.all([
    send(shopEmail(), `Ακύρωση · ${m.dayLabel} ${m.time} · ${m.firstName} ${m.lastName}`, BookingCancelled({ b: m, audience: "shop", by })),
    b.email && send(b.email, `Ακύρωση ραντεβού · ${m.dayLabel} ${m.time}`, BookingCancelled({ b: m, audience: "customer", by }), shopEmail()),
  ]);
}
