/**
 * ΥΠΗΡΕΣΙΕΣ & ΤΙΜΕΣ: άλλαξε ελεύθερα.
 * - id: σταθερό, λατινικά, μην το αλλάζεις αφού υπάρχουν κρατήσεις.
 * - price: σε ευρώ (προεπιλογή: αλλάζει και από admin → Ρυθμίσεις).
 * - duration: ενδεικτικό. Κάθε ραντεβού πιάνει μία μισάωρη θέση.
 * - Μετά από αλλαγές, τρέξε `npm run seed` για να ενημερωθεί και η βάση.
 */
export type Service = {
  id: string;
  name: string;
  /** Σύντομο όνομα για τη γραμμή σύνοψης ("ΚΟΥΡΕΜΑ"). */
  short: string;
  description?: string;
  price: number;
  /** Κείμενο δίπλα στην τιμή, π.χ. "/ περιοχή". */
  priceSuffix?: string;
  /** Σήμα "Δημοφιλές" στον τιμοκατάλογο και στην κράτηση. */
  popular?: boolean;
  /** Μειωμένη τιμή όταν επιλέγεται μαζί με κάποια από τις `withAny`. */
  comboPrice?: { price: number; withAny: string[]; label: string };
  duration: number;
};

export const SERVICES: Service[] = [
  {
    id: "haircut",
    name: "Ανδρικό κούρεμα",
    short: "Κούρεμα",
    description: "Ψαλίδι & μηχανή, λούσιμο, φινίρισμα",
    price: 14,
    duration: 30,
    popular: true,
  },
  {
    id: "haircut-beard",
    name: "Κούρεμα & μούσι",
    short: "Κούρεμα & μούσι",
    description: "Πλήρες κούρεμα και σχηματισμός γενειάδας",
    price: 17,
    duration: 45,
  },
  { id: "fade", name: "Fade", short: "Fade", description: "Καθαρό, σβηστό fade", price: 9, duration: 20 },
  {
    id: "beard",
    name: "Περιποίηση γενειάδας",
    short: "Μούσι",
    description: "Περίγραμμα, κόντεμα, φινίρισμα",
    price: 5,
    duration: 15,
  },
  { id: "head-shave", name: "Ξύρισμα κεφαλιού", short: "Ξύρισμα", price: 10, duration: 20 },
  { id: "kids", name: "Παιδικό κούρεμα", short: "Παιδικό", price: 12, duration: 25 },
];

export const serviceById = (id: string, services: Service[] = SERVICES) => services.find((s) => s.id === id);

/** Τιμή μιας υπηρεσίας μέσα σε μια επιλογή (εφαρμόζει τις combo τιμές). */
export function priceInSelection(service: Service, selectedIds: string[]): number {
  if (service.comboPrice && selectedIds.some((id) => service.comboPrice!.withAny.includes(id))) {
    return service.comboPrice.price;
  }
  return service.price;
}

/** Σύνολα για μια επιλογή υπηρεσιών. Αγνοεί άγνωστα ids. */
export function computeTotals(selectedIds: string[], services: Service[] = SERVICES) {
  const items = selectedIds.map((id) => serviceById(id, services)).filter((s): s is Service => Boolean(s));
  const priced = items.map((s) => ({ ...s, finalPrice: priceInSelection(s, selectedIds) }));
  return {
    items: priced,
    price: priced.reduce((sum, s) => sum + s.finalPrice, 0),
    duration: priced.reduce((sum, s) => sum + s.duration, 0),
  };
}

export const formatPrice = (n: number) =>
  `${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")}€`;
