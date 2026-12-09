/**
 * Date helpers pinned to Europe/Athens, independent of the server's timezone
 * (Vercel runs in UTC). Calendar days are plain "YYYY-MM-DD" strings; instants
 * are JS Dates / ISO strings in UTC.
 */
import { BOOKING, type Weekday } from "./config";

const TZ = BOOKING.timezone;

const partsFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function zonedParts(date: Date) {
  const p = Object.fromEntries(partsFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return {
    y: Number(p.year),
    m: Number(p.month),
    d: Number(p.day),
    h: Number(p.hour),
    min: Number(p.minute),
    s: Number(p.second),
  };
}

/** Minutes Athens is ahead of UTC at a given instant (120 or 180). */
function offsetMinutes(date: Date): number {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

/** Athens wall-clock ("2026-12-08", "20:00") → UTC instant. DST-safe. */
export function athensToUtc(day: string, time: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  let utc = guess - offsetMinutes(new Date(guess)) * 60000;
  // Second pass corrects the guess when it straddles a DST switch.
  const off2 = offsetMinutes(new Date(utc));
  utc = guess - off2 * 60000;
  return new Date(utc);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** UTC instant → Athens "YYYY-MM-DD". */
export function athensDay(date: Date): string {
  const p = zonedParts(date);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

/** UTC instant → Athens "HH:mm". */
export function athensTime(date: Date): string {
  const p = zonedParts(date);
  return `${pad(p.h)}:${pad(p.min)}`;
}

export const todayAthens = (now = new Date()) => athensDay(now);

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Monday = 0 … Sunday = 6. */
export function weekdayOf(day: string): Weekday {
  const [y, m, d] = day.split("-").map(Number);
  return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) as Weekday;
}

/** Monday of the week containing `day`. */
export const startOfWeek = (day: string) => addDays(day, -weekdayOf(day));

export const isValidDay = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && addDays(s, 0) === s;

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const fromMinutes = (n: number) => `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;

/** Greek uppercase without accents (Greek typography drops tonos in caps). */
export const upperGreek = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

// Formatting is done on a UTC-noon Date of the calendar day so the weekday/month
// never shifts, whatever the viewer's timezone.
const noon = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
};
const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("el-GR", { timeZone: "UTC", ...opts });
const fShort = fmt({ weekday: "short", day: "numeric", month: "short" });
const fLong = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fMonth = fmt({ month: "long", year: "numeric" });

/** "Τρί 8 Δεκ" */
export const formatDayShort = (day: string) => fShort.format(noon(day)).replace(/,/g, "");
/** "Τρίτη 8 Δεκεμβρίου 2026" */
export const formatDayLong = (day: string) => fLong.format(noon(day)).replace(/,/g, "");
/** "Δεκέμβριος 2026" */
export const formatMonth = (day: string) => {
  const s = fMonth.format(noon(day));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// ─── Fixed Greek labels (never depend on the device locale: no "Dec", no "PM") ───
export const MONTHS_SHORT = ["Ιαν", "Φεβ", "Μαρ", "Απρ", "Μαΐ", "Ιουν", "Ιουλ", "Αυγ", "Σεπ", "Οκτ", "Νοε", "Δεκ"];
export const MONTHS_LONG = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
/** Monday-first, like weekdayOf(). */
export const WEEKDAYS_LONG = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"];
export const WEEKDAYS_SHORT = ["Δευ", "Τρί", "Τετ", "Πέμ", "Παρ", "Σάβ", "Κυρ"];

const ymd = (day: string) => day.split("-").map(Number) as [number, number, number];

/** "8 Δεκ 2026" */
export const formatDayMed = (day: string) => {
  const [y, m, d] = ymd(day);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
};
/** "Τρίτη 8 Δεκ" */
export const formatDayAdmin = (day: string) => {
  const [, m, d] = ymd(day);
  return `${WEEKDAYS_LONG[weekdayOf(day)]} ${d} ${MONTHS_SHORT[m - 1]}`;
};
/** "Δεκέμβριος 2026" */
export const monthTitle = (day: string) => {
  const [y, m] = ymd(day);
  return `${MONTHS_LONG[m - 1]} ${y}`;
};
/** First day of the month containing `day`. */
export const startOfMonth = (day: string) => `${day.slice(0, 8)}01`;
/** Same day-of-month clamped, `n` months away (only the month matters to callers). */
export const addMonths = (day: string, n: number) => {
  const [y, m] = ymd(day);
  const dt = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-01`;
};
/** Minutes since Athens midnight for an instant. */
export const athensMinutes = (date: Date) => toMinutes(athensTime(date));
