import type { Block, Booking, BookingStatus, NewBooking, PushSub } from "../types";

/** Contact person of a group booking (2+ people). */
export type NewGroup = { contactName: string; phone: string | null; email: string | null };

export type InsertGroupInput = {
  /** null for a single person: no booking_groups row. */
  group: NewGroup | null;
  /** One row per person; groupId is filled in by the repo. */
  items: Omit<NewBooking, "groupId">[];
  /** Chairs per barber per slot. */
  capacity: number;
  /** Admin override: insert even when the slot is full. */
  force: boolean;
};
export type InsertGroupResult = { ok: true; bookings: Booking[] } | { ok: false; reason: "capacity" };

export type MoveResult = { ok: true; booking: Booking } | { ok: false; reason: "capacity" | "gone" };

/** Lightweight row for month calendars (counts only). */
export type BookingStub = Pick<Booking, "barberId" | "startAt" | "status">;

/** Storage interface: implemented by Supabase (prod) and memory (local demo). */
export interface Repo {
  readonly mode: "supabase" | "memory";
  /** Bookings that START within [fromISO, toISO). Only those holding a chair (confirmed, completed) unless includeCancelled (= every status). */
  listBookings(fromISO: string, toISO: string, opts?: { includeCancelled?: boolean }): Promise<Booking[]>;
  /** Barber, start and status of every booking starting within [fromISO, toISO). */
  listBookingStubs(fromISO: string, toISO: string): Promise<BookingStub[]>;
  /** Blocks that OVERLAP [fromISO, toISO). */
  listBlocks(fromISO: string, toISO: string): Promise<Block[]>;
  /**
   * Inserts every person of a booking in ONE transaction, serialized per
   * (barber, slot): fails with "capacity" if any slot would go over capacity.
   */
  insertGroup(input: InsertGroupInput): Promise<InsertGroupResult>;
  getBookingById(id: string): Promise<Booking | null>;
  getBookingByToken(token: string): Promise<Booking | null>;
  /** Every person of a group, in seat order. */
  listGroup(groupId: string): Promise<Booking[]>;
  /** Sets status=cancelled if currently confirmed; returns the updated row or null. */
  cancelBooking(id: string): Promise<Booking | null>;
  /** Cancels every confirmed person of the group; returns the rows that changed. */
  cancelGroup(groupId: string): Promise<Booking[]>;
  /** Sets `to` if the current status is one of `from`; returns the updated row or null. */
  setStatus(id: string, to: BookingStatus, from: BookingStatus[]): Promise<Booking | null>;
  /** New barber/time for a confirmed booking, with the same capacity check as inserting. */
  moveBooking(id: string, barberId: string, startAt: string, endAt: string, capacity: number, force: boolean): Promise<MoveResult>;
  deleteBooking(id: string): Promise<void>;
  /** Every booking that has a phone (customer history). */
  listCustomerBookings(): Promise<Booking[]>;
  insertBlock(b: Omit<Block, "id">): Promise<Block>;
  deleteBlock(id: string): Promise<void>;
  isPhoneBlocked(phone: string): Promise<boolean>;
  listBlockedPhones(): Promise<string[]>;
  setPhoneBlocked(phone: string, blocked: boolean): Promise<void>;
  listPushSubs(): Promise<PushSub[]>;
  savePushSub(s: PushSub, userAgent: string | null): Promise<void>;
  deletePushSub(endpoint: string): Promise<void>;
  /** Raw stored shop settings (admin → Ρυθμίσεις), null when never saved. */
  getSettings(): Promise<unknown>;
  saveSettings(data: unknown): Promise<void>;
  /** GDPR retention: strips personal data from bookings that started before `beforeISO`. Returns how many rows. */
  anonymizeBefore(beforeISO: string): Promise<number>;
  /** Changes whenever a booking or block changes (cheap polling). */
  changeStamp(): Promise<string>;
  /** true = allowed. Records the hit. */
  hitRateLimit(key: string, max: number, windowSec: number): Promise<boolean>;
}

/** What retention leaves in place of the customer's name. */
export const ANON_NAME = "—";
