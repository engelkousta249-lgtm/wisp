import { HOURS, WEEKDAY_LABELS, type TimeRange, type Weekday } from "./config";
import { athensTime, todayAthens, toMinutes, weekdayOf } from "./time";

const SHORT: Record<Weekday, string> = { 0: "Δευ", 1: "Τρί", 2: "Τετ", 3: "Πέμ", 4: "Παρ", 5: "Σάβ", 6: "Κυρ" };
export const WEEKDAY_SHORT = SHORT;

export const rangesLabel = (r: TimeRange[] | null) =>
  r?.length ? r.map((x) => `${x.open}–${x.close}`).join(", ") : "Κλειστά";

/** Groups consecutive weekdays with identical hours: "Τρί – Σάβ · 09:00–20:00". */
type Hours = typeof HOURS;

export function groupedHours(hours: Hours = HOURS) {
  const days = [0, 1, 2, 3, 4, 5, 6] as Weekday[];
  const groups: { from: Weekday; to: Weekday; label: string }[] = [];
  for (const d of days) {
    const label = rangesLabel(hours[d]);
    const last = groups.at(-1);
    if (last && last.label === label && last.to === d - 1) last.to = d;
    else groups.push({ from: d, to: d, label });
  }
  return groups.map((g) => ({
    days: g.from === g.to ? WEEKDAY_LABELS[g.from] : `${SHORT[g.from]} – ${SHORT[g.to]}`,
    hours: g.label,
    closed: g.label === "Κλειστά",
  }));
}

export const weeklyHours = (hours: Hours = HOURS) =>
  ([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((d) => ({ day: d, label: WEEKDAY_LABELS[d], hours: rangesLabel(hours[d]) }));

/** Open/closed status right now in Athens. */
export function openStatus(now = new Date(), hours: Hours = HOURS) {
  const wd = weekdayOf(todayAthens(now));
  const t = toMinutes(athensTime(now));
  const ranges = hours[wd] ?? [];
  const current = ranges.find((r) => t >= toMinutes(r.open) && t < toMinutes(r.close));
  if (current) return { open: true, text: `Ανοιχτά τώρα · κλείνει ${current.close}` };
  const next = ranges.find((r) => toMinutes(r.open) > t);
  if (next) return { open: false, text: `Κλειστά · ανοίγει ${next.open}` };
  return { open: false, text: "Κλειστά τώρα" };
}

export const todayWeekday = (now = new Date()) => weekdayOf(todayAthens(now));
