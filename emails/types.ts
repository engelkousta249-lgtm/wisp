/** View model passed to every email template (pre-formatted, Greek). */
export type EmailBooking = {
  firstName: string;
  lastName: string;
  phone: string;
  phoneTel: string;
  email: string | null;
  note: string | null;
  dayLabel: string; // "Τρίτη 8 Δεκεμβρίου 2026"
  time: string; // "20:00" (first time of a group)
  barber: string;
  /** Group of 2+: "Ελάτε και οι 2 στις 09:00 · Κώστας"; null for one person. */
  plan: string | null;
  party: number;
  /** One line per service; in a group, prefixed with the person ("Άτομο 2 · Fade"). */
  services: { name: string; price: string }[];
  total: string;
  cancelUrl: string;
  icsUrl: string;
  mapUrl: string;
  adminUrl: string;
  siteUrl: string;
  address: string;
  shopPhone: string;
  shopPhoneTel: string;
};
