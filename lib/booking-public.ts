/** Client-safe booking types returned by the server action. */
export type PublicBooking = {
  id: string;
  /** Cancels the whole group. */
  cancelToken: string;
  date: string;
  /** First time of the group. */
  time: string;
  /** "Ελάτε και οι 2 στις 09:00 · Κώστας" / "09:00 · 2 άτομα (Κώστας) — 09:30 · 1 άτομο (Κώστας)". */
  planText: string;
  barberName: string;
  people: { label: string; time: string; barberName: string; services: { name: string; price: number }[]; price: number }[];
  totalPrice: number;
  email: string | null;
};

export type BookingActionResult =
  | { ok: true; booking: PublicBooking }
  | {
      ok: false;
      code: "invalid" | "unavailable" | "rate" | "spam" | "server" | "blocked";
      error: string;
      fieldErrors?: Record<string, string[] | undefined>;
    };

/** Older walk-ins stored this as last name, before last name became nullable. */
export const NO_LAST_NAME = "—";
export const displayName = (first: string, last: string | null) => (!last || last === NO_LAST_NAME ? first : `${first} ${last}`);
