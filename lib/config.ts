/**
 * ─────────────────────────────────────────────────────────────────────────
 *  WISP · ΚΕΝΤΡΙΚΕΣ ΡΥΘΜΙΣΕΙΣ
 *  Αυτό είναι το ΜΟΝΑΔΙΚΟ αρχείο για ωράριο, στοιχεία επικοινωνίας και
 *  κανόνες κρατήσεων. Άλλαξε τιμές εδώ → αλλάζουν παντού (site, κρατήσεις,
 *  Google schema, emails).
 * ─────────────────────────────────────────────────────────────────────────
 */

/** 0 = Δευτέρα … 6 = Κυριακή (η εβδομάδα ξεκινά Δευτέρα). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Ένα διάστημα λειτουργίας, ώρες "HH:mm" σε ώρα Ελλάδας. */
export type TimeRange = { open: string; close: string };

export const SITE = {
  name: "WISP",
  tagline: "crafted for men",
  motto: "Good cuts, good people, no bad vibes.",
  /** Τελικό domain, χωρίς "/" στο τέλος. Ορίζεται στο Vercel ως NEXT_PUBLIC_SITE_URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://wisp-barber.gr").replace(/\/$/, ""),
  locale: "el_GR",
} as const;

export const CONTACT = {
  addressLine: "Λεωφ. Δημοκρατίας 59",
  postalCode: "713 06",
  city: "Ηράκλειο",
  region: "Κρήτη",
  country: "GR",
  /** TODO(owner): επιβεβαίωσε τις συντεταγμένες από το Google Maps (δεξί κλικ στο pin). */
  geo: { lat: 35.3345, lng: 25.1418 },
  phoneLandline: { display: "2810 285778", tel: "+302810285778" },
  phoneMobile: { display: "694 940 7724", tel: "+306949407724" },
  /** Μόνο για ειδοποιήσεις (Resend) και τις νομικές σελίδες: δεν εμφανίζεται στο site. */
  email: "wisp5995@gmail.com",
  instagram: { handle: "@wisp_59", url: "https://www.instagram.com/wisp_59/" },
  tiktok: { handle: "@wisp_59", url: "https://www.tiktok.com/@wisp_59" },
  facebook: { handle: "Wisp.59", url: "https://www.facebook.com/Wisp.59" },
  /** TODO(owner): βάλε το link "Κριτικές" του Google Business Profile σου. */
  googleReviewsUrl:
    "https://www.google.com/maps/search/?api=1&query=WISP+%CE%9B%CE%B5%CF%89%CF%86.+%CE%94%CE%B7%CE%BC%CE%BF%CE%BA%CF%81%CE%B1%CF%84%CE%AF%CE%B1%CF%82+59+%CE%97%CF%81%CE%AC%CE%BA%CE%BB%CE%B5%CE%B9%CE%BF",
} as const;

/** Βαθμολογία Google (ενημέρωσέ την χειροκίνητα όταν αλλάζει). */
export const RATING = { value: 5.0, count: 132 } as const;

/**
 * ΩΡΑΡΙΟ ΚΑΤΑΣΤΗΜΑΤΟΣ
 * TODO(owner): συμπλήρωσε τις πραγματικές ώρες. Το κλείσιμο είναι 20:00.
 * - null      → κλειστά όλη τη μέρα
 * - [ {...} ] → ένα διάστημα
 * - [ {...}, {...} ] → σπαστό ωράριο (π.χ. 09:00–14:00 και 17:00–20:00)
 */
export const HOURS: Record<Weekday, TimeRange[] | null> = {
  0: null, // Δευτέρα: TODO
  1: [{ open: "09:00", close: "20:00" }], // Τρίτη: TODO
  2: [{ open: "09:00", close: "20:00" }], // Τετάρτη: TODO
  3: [{ open: "09:00", close: "20:00" }], // Πέμπτη: TODO
  4: [{ open: "09:00", close: "20:00" }], // Παρασκευή: TODO
  5: [{ open: "09:00", close: "20:00" }], // Σάββατο: TODO
  6: null, // Κυριακή: κλειστά
};

/** Μέρες που το κατάστημα είναι κλειστό (αργίες, άδειες), μορφή "YYYY-MM-DD". */
export const CLOSED_DATES: string[] = [
  "2026-12-25",
  "2026-12-26",
  "2027-01-01",
  "2027-01-06",
];

export const BOOKING = {
  timezone: "Europe/Athens",
  /** Πόσες μέρες μπροστά δέχεται κρατήσεις (μαζί με σήμερα). */
  daysAhead: 20,
  /**
   * Κάθε ραντεβού πιάνει ΜΙΑ θέση μισής ώρας (09:00, 09:30, …), όποιες
   * υπηρεσίες κι αν διαλέξει, όπως στο τετράδιο του μαγαζιού.
   */
  slotStepMin: 30,
  /** Ελάχιστος χρόνος από τώρα για κράτηση (λεπτά). */
  minLeadMin: 30,
  /** Ο πελάτης μπορεί να ακυρώσει online έως τόσα λεπτά πριν. */
  cancelCutoffMin: 120,
  /** Αντι-spam: μέγιστες κρατήσεις ανά IP μέσα σε `rateWindowSec`. */
  rateMax: 5,
  rateWindowSec: 600,
} as const;

/** Κάθε barber δουλεύει 2 καρέκλες: έως 2 ραντεβού στην ίδια μισάωρη θέση. */
export const SLOT_CAPACITY_PER_BARBER = 2;

/** Μέγιστα άτομα σε μία κράτηση (παρέα, πατέρας + παιδιά). */
export const MAX_PARTY_SIZE = 4;

/** Πού φυλάσσονται τα δεδομένα (για την πολιτική απορρήτου). Το Supabase project είναι στο AWS eu-west-1. */
export const DATA_LOCATION = "Supabase, σε servers εντός ΕΕ (Ιρλανδία)";

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  0: "Δευτέρα",
  1: "Τρίτη",
  2: "Τετάρτη",
  3: "Πέμπτη",
  4: "Παρασκευή",
  5: "Σάββατο",
  6: "Κυριακή",
};

/** Links πλοήγησης (anchor ids των sections). */
export const NAV_LINKS = [
  { href: "#booking", label: "Ραντεβού" },
  { href: "#services", label: "Τιμές" },
  { href: "#shop", label: "Το κουρείο" },
  { href: "#barbers", label: "Barbers" },
  { href: "#location", label: "Επικοινωνία" },
] as const;

export const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `${CONTACT.addressLine}, ${CONTACT.postalCode} ${CONTACT.city}`,
)}`;
export const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
  `WISP, ${CONTACT.addressLine}, ${CONTACT.postalCode} ${CONTACT.city}`,
)}&z=17&output=embed`;
