"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { BOOKING, CONTACT } from "@/lib/config";
import { bookingSchema } from "@/lib/validation";
import { barberName, createGroupBooking } from "@/lib/booking";
import { planText } from "@/lib/group";
import { repo } from "@/lib/db";
import { clientIp, ipKey } from "@/lib/security";
import { sendBookingEmails } from "@/lib/email";
import { notifyAdmins } from "@/lib/push";
import { athensDay, athensTime } from "@/lib/time";
import type { BookingActionResult } from "@/lib/booking-public";

/**
 * Public booking endpoint. Order matters: cheap checks first (schema,
 * honeypot, timing), then rate limit, then the authoritative availability
 * re-check + one atomic insert for the whole party (capacity under a lock).
 */
export async function submitBooking(input: unknown): Promise<BookingActionResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "invalid",
      error: "Έλεγξε τα στοιχεία της φόρμας.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  const d = parsed.data;

  // Bots fill hidden fields and submit instantly. Answer vaguely.
  if (d.website || Date.now() - d.startedAt < 3000) {
    return { ok: false, code: "spam", error: "Κάτι πήγε στραβά. Δοκίμασε ξανά σε λίγο." };
  }

  try {
    const ip = clientIp(await headers());
    const allowed = await repo().hitRateLimit(await ipKey("book", ip), BOOKING.rateMax, BOOKING.rateWindowSec);
    if (!allowed) {
      return {
        ok: false,
        code: "rate",
        error: `Πολλές προσπάθειες από αυτή τη σύνδεση. Δοκίμασε σε λίγα λεπτά ή πάρε μας στο ${CONTACT.phoneLandline.display}.`,
      };
    }

    // Blocked by the shop (repeated no-shows etc.): polite, no details.
    if (await repo().isPhoneBlocked(d.phone)) {
      return {
        ok: false,
        code: "blocked",
        error: `Για να κλείσεις ραντεβού, τηλεφώνησέ μας στο ${CONTACT.phoneLandline.display}. Θα χαρούμε να σε εξυπηρετήσουμε!`,
      };
    }

    const people = d.people?.length ? d.people : [{ serviceIds: d.serviceIds ?? [], name: null }];
    const res = await createGroupBooking({
      date: d.date,
      time: d.time,
      barberId: d.barberId,
      people,
      firstName: d.firstName,
      lastName: d.lastName,
      phone: d.phone,
      email: d.email,
      note: d.note,
    });
    if (!res.ok) {
      return res.error === "invalid"
        ? { ok: false, code: "invalid", error: "Η κράτηση δεν είναι έγκυρη. Ξεκίνα ξανά." }
        : {
            ok: false,
            code: "unavailable",
            error: people.length > 1 ? "Αυτή η ώρα δεν χωράει πια όλη την παρέα. Διάλεξε μια άλλη." : "Αυτή η ώρα μόλις κλείστηκε. Διάλεξε μια άλλη.",
          };
    }

    const group = res.bookings;
    const contact = group[0];
    after(() => notifyAdmins(group, "new"));
    await sendBookingEmails(group);
    return {
      ok: true,
      booking: {
        id: contact.id,
        cancelToken: contact.cancelToken,
        date: athensDay(new Date(contact.startAt)),
        time: res.plan[0].time,
        planText: planText(res.plan, barberName),
        barberName: [...new Set(group.map((b) => barberName(b.barberId)))].join(", "),
        people: group.map((b, i) => ({
          label: group.length > 1 ? (i === 0 || b.firstName !== contact.firstName ? b.firstName : (b.personLabel ?? `Άτομο ${i + 1}`)) : b.firstName,
          time: athensTime(new Date(b.startAt)),
          barberName: barberName(b.barberId),
          services: b.services.map((s) => ({ name: s.name, price: s.price })),
          price: b.totalPrice,
        })),
        totalPrice: group.reduce((sum, b) => sum + b.totalPrice, 0),
        email: contact.email,
      },
    };
  } catch (e) {
    console.error("[booking] failed", e);
    return {
      ok: false,
      code: "server",
      error: `Πρόβλημα σύνδεσης. Δοκίμασε ξανά ή κλείσε τηλεφωνικά στο ${CONTACT.phoneLandline.display}.`,
    };
  }
}
