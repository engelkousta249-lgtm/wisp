import { z } from "zod";
import { SERVICES } from "./services";
import { MAX_PARTY_SIZE } from "./config";
import { BARBERS } from "./barbers";
import { isValidDay } from "./time";

/** Strip spaces/dashes and a +30 / 0030 prefix → "69XXXXXXXX". */
export const normalizePhone = (raw: string) =>
  raw.replace(/[\s\-().]/g, "").replace(/^(\+30|0030)/, "");

export const GREEK_MOBILE = /^69\d{8}$/;

const serviceIds = SERVICES.map((s) => s.id);
const barberIds = BARBERS.map((b) => b.id);

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `Συμπλήρωσε ${label}`)
    .max(40, "Πολύ μεγάλο")
    .regex(/^[\p{L}\s'.-]+$/u, "Μόνο γράμματα");

export const detailsSchema = z.object({
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((v) => GREEK_MOBILE.test(v), "Κινητό 10 ψηφίων που ξεκινά από 69"),
  firstName: name("όνομα"),
  lastName: name("επώνυμο"),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === "" || z.email().safeParse(v).success, "Μη έγκυρο email")
    .transform((v) => (v === "" ? null : v.toLowerCase())),
  note: z
    .string()
    .trim()
    .max(300, "Έως 300 χαρακτήρες")
    .transform((v) => (v === "" ? null : v)),
  consent: z.literal(true, { error: "Απαιτείται αποδοχή" }),
});

const serviceList = z
  .array(z.enum(serviceIds as [string, ...string[]]))
  .min(1, "Διάλεξε υπηρεσία")
  .max(6)
  .refine((a) => new Set(a).size === a.length);

export const bookingSchema = detailsSchema.extend({
  date: z.string().refine(isValidDay, "Μη έγκυρη ημερομηνία"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  barberId: z.enum(["any", ...barberIds] as [string, ...string[]]),
  /** One entry per person; person 1 is the contact. */
  people: z
    .array(
      z.object({
        serviceIds: serviceList,
        name: z
          .string()
          .trim()
          .max(40, "Πολύ μεγάλο")
          .regex(/^[\p{L}\s'.-]*$/u, "Μόνο γράμματα")
          .optional()
          .transform((v) => (v ? v : null)),
      }),
    )
    .min(1)
    .max(MAX_PARTY_SIZE)
    .optional(),
  /** Older clients (single person). */
  serviceIds: serviceList.optional(),
  // Anti-spam: hidden field must stay empty; form must take > 3s to fill.
  website: z.string().max(0).optional().default(""),
  startedAt: z.number().int(),
}).refine((v) => v.people?.length || v.serviceIds?.length, { message: "Διάλεξε υπηρεσία", path: ["people"] });

export type BookingInput = z.input<typeof bookingSchema>;
