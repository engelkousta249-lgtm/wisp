/** Shared domain types (DB rows mapped to camelCase). */

export type ServiceSnapshot = { id: string; name: string; price: number; duration: number };

/**
 * "completed" is set by the shop ("Ήρθε"); a confirmed booking whose slot has
 * ended also counts as completed.
 */
export type BookingStatus = "confirmed" | "cancelled" | "no_show" | "completed";

export type Booking = {
  id: string;
  barberId: string;
  serviceIds: string[];
  services: ServiceSnapshot[];
  startAt: string; // ISO UTC
  endAt: string; // ISO UTC, end of service
  blockedUntil: string; // ISO UTC, endAt + buffer: what the DB overlap constraint uses
  totalPrice: number;
  totalDuration: number;
  firstName: string;
  /** null for walk-ins booked by the shop with a first name only. */
  lastName: string | null;
  /** null for walk-ins booked by the shop without a phone. */
  phone: string | null;
  email: string | null;
  note: string | null;
  status: BookingStatus;
  /** Group booking (several people): shared id and a label per person. */
  groupId: string | null;
  personLabel: string | null;
  cancelToken: string;
  cancelledAt: string | null;
  createdAt: string;
};

export type NewBooking = Omit<Booking, "id" | "status" | "cancelledAt" | "createdAt">;

export type Block = {
  id: string;
  /** null = whole shop */
  barberId: string | null;
  startAt: string;
  endAt: string;
  reason: string | null;
};

/** barbers: who can take the whole party that day; any: whether "Οποιοσδήποτε" can. */
export type DayAvailability = { date: string; barbers: string[]; any: boolean };

/** Booking as sent to the admin browser (no cancel token). */
export type AdminBooking = Pick<
  Booking,
  "id" | "barberId" | "services" | "startAt" | "endAt" | "totalPrice" | "firstName" | "lastName" | "phone" | "email" | "note" | "status" | "createdAt" | "groupId" | "personLabel"
> & { pending?: boolean };

export type PushSub = { endpoint: string; p256dh: string; auth: string };
