/** Minimal RFC 5545 calendar file for one booking or a group (works in Apple/Google/Outlook). */
import { CONTACT, SITE } from "./config";
import { planOf, planText } from "./group";
import type { Booking } from "./types";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Fold lines at 75 octets (UTF-8 aware, Greek chars are 2 bytes). */
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/** One event from the group's first time to the end of its last slot. */
export function bookingIcs(group: Booking[], barberName: (id: string) => string): string {
  const all = [...group].sort((x, y) => x.startAt.localeCompare(y.startAt));
  const b = all[0];
  const end = all.reduce((m, x) => (x.endAt > m ? x.endAt : m), b.endAt);
  const services = all.flatMap((x) => x.services.map((s) => s.name)).join(", ");
  const barber = all.length > 1 ? planText(planOf(all), barberName) : barberName(b.barberId);
  const total = all.reduce((sum, x) => sum + x.totalPrice, 0);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//WISP//Booking//EL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${b.id}@wisp`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(b.startAt)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(all.length > 1 ? `WISP · ${all.length} άτομα` : `WISP · ${services}`)}`,
    `LOCATION:${esc(`WISP, ${CONTACT.addressLine}, ${CONTACT.postalCode} ${CONTACT.city}`)}`,
    `DESCRIPTION:${esc(
      `${all.length > 1 ? "Ώρες" : "Barber"}: ${barber}\nΥπηρεσίες: ${services}\nΣύνολο: ${total}€\nΤηλ.: ${CONTACT.phoneLandline.display}\nΑκύρωση: ${SITE.url}/akyrosi/${b.cancelToken}`,
    )}`,
    `GEO:${CONTACT.geo.lat};${CONTACT.geo.lng}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Ραντεβού στο WISP",
    "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
