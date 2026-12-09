/**
 * BARBERS: πρόσθεσε / άλλαξε άτομα εδώ.
 * - id: σταθερό, λατινικά, μην το αλλάζεις αφού υπάρχουν κρατήσεις.
 * - workDays: 0 = Δευτέρα … 6 = Κυριακή.
 * - hours (προαιρετικό): διαφορετικό ωράριο ανά μέρα. Χωρίς αυτό, ισχύει
 *   το ωράριο του καταστήματος (lib/config.ts). Ένας barber δεν μπορεί
 *   ποτέ να δουλέψει εκτός ωραρίου καταστήματος.
 * - photo: βάλε τη φωτογραφία στο /public/images/barbers/ (κάθετη 4:5, ~1000px).
 * - Μετά από αλλαγές, τρέξε `npm run seed`.
 */
import type { TimeRange, Weekday } from "./config";

export type Barber = {
  id: string;
  name: string;
  role: string;
  /** Προαιρετικό, δεν εμφανίζεται πλέον στο site. */
  specialty?: string;
  photo: string;
  workDays: Weekday[];
  hours?: Partial<Record<Weekday, TimeRange[]>>;
  instagram?: string;
};

export const BARBERS: Barber[] = [
  {
    id: "kostas",
    name: "Κώστας",
    role: "Founder · Barber",
    photo: "/images/barbers/kostas-v2.webp",
    workDays: [1, 2, 3, 4, 5],
  },
  {
    // Το id μένει "barber-2" (σταθερό για τις κρατήσεις).
    id: "barber-2",
    name: "Μάνος",
    role: "Barber",
    photo: "/images/barbers/manos.webp",
    workDays: [1, 2, 3, 4, 5], // Τρί–Σάβ
  },
];

export const barberById = (id: string) => BARBERS.find((b) => b.id === id);
