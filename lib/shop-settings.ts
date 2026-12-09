/**
 * Editable shop settings (admin → Ρυθμίσεις): hours, barber work days and
 * service prices. Stored in Supabase; the values in lib/config.ts,
 * lib/barbers.ts and lib/services.ts are the defaults. Pure: client-safe.
 */
import { HOURS, type TimeRange, type Weekday } from "./config";
import { BARBERS, type Barber } from "./barbers";
import { SERVICES, type Service } from "./services";

export type ShopSettings = {
  hours: Record<Weekday, TimeRange[] | null>;
  workDays: Record<string, Weekday[]>;
  prices: Record<string, number>;
};

export const DEFAULT_SETTINGS: ShopSettings = {
  hours: HOURS,
  workDays: Object.fromEntries(BARBERS.map((b) => [b.id, b.workDays])),
  prices: Object.fromEntries(SERVICES.map((s) => [s.id, s.price])),
};

const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as Weekday[];
const hhmm = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;

/** Merge whatever is stored with the defaults, dropping anything invalid. */
export function normalizeSettings(raw: unknown): ShopSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof ShopSettings, unknown>>;
  const hoursIn = (r.hours ?? {}) as Record<string, unknown>;
  const hours = Object.fromEntries(
    WEEKDAYS.map((d) => {
      const v = hoursIn[d];
      if (v === null) return [d, null];
      if (Array.isArray(v)) {
        const ranges = v.filter(
          (x): x is TimeRange => !!x && hhmm.test((x as TimeRange).open) && hhmm.test((x as TimeRange).close) && (x as TimeRange).close > (x as TimeRange).open,
        );
        return [d, ranges.length ? ranges : null];
      }
      return [d, DEFAULT_SETTINGS.hours[d]];
    }),
  ) as ShopSettings["hours"];
  const wdIn = (r.workDays ?? {}) as Record<string, unknown>;
  const workDays = Object.fromEntries(
    BARBERS.map((b) => {
      const v = wdIn[b.id];
      return [b.id, Array.isArray(v) ? (v.filter((d) => WEEKDAYS.includes(d as Weekday)) as Weekday[]) : DEFAULT_SETTINGS.workDays[b.id]];
    }),
  );
  const prIn = (r.prices ?? {}) as Record<string, unknown>;
  const prices = Object.fromEntries(
    SERVICES.map((s) => {
      const v = Number(prIn[s.id]);
      return [s.id, Number.isFinite(v) && v >= 0 && v <= 500 ? Math.round(v * 100) / 100 : s.price];
    }),
  );
  return { hours, workDays, prices };
}

export type Effective = { hours: ShopSettings["hours"]; barbers: Barber[]; services: Service[] };

/** Barbers and services with the stored overrides applied. */
export function effective(s: ShopSettings = DEFAULT_SETTINGS): Effective {
  return {
    hours: s.hours,
    barbers: BARBERS.map((b) => ({ ...b, workDays: s.workDays[b.id] ?? b.workDays })),
    services: SERVICES.map((x) => ({ ...x, price: s.prices[x.id] ?? x.price })),
  };
}
