"use client";

import { memo } from "react";
import { addDays, addMonths, formatDayMed, monthTitle, startOfMonth, startOfWeek } from "@/lib/time";

const HEAD = ["Δε", "Τρ", "Τε", "Πε", "Πα", "Σα", "Κυ"];

export type DayInfo = { count?: number; off?: boolean };

type Props = {
  selected: string;
  today: string;
  /** Any day of the month (or week, when collapsed) on screen. */
  cursor: string;
  onCursor: (day: string) => void;
  onSelect: (day: string) => void;
  collapsed?: boolean;
  onToggle?: () => void;
  info?: (day: string) => DayInfo;
  min?: string;
  max?: string;
  /** Smaller cells for pickers inside sheets. */
  compact?: boolean;
  /** Days shown as part of a selected range. */
  highlight?: (day: string) => boolean;
};

/** Monday-first month grid in the style of the public booking calendar; collapses to one week. */
export const MonthCalendar = memo(function MonthCalendar({
  selected,
  today,
  cursor,
  onCursor,
  onSelect,
  collapsed = false,
  onToggle,
  info,
  min,
  max,
  compact = false,
  highlight,
}: Props) {
  const month = startOfMonth(cursor);
  const from = collapsed ? startOfWeek(cursor) : startOfWeek(month);
  const to = collapsed ? addDays(from, 6) : addDays(startOfWeek(addDays(addMonths(month, 1), -1)), 6);
  const cells: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) cells.push(d);

  const step = (dir: 1 | -1) => onCursor(collapsed ? addDays(cursor, 7 * dir) : addMonths(cursor, dir));
  const canPrev = !min || (collapsed ? addDays(from, -1) >= min : addDays(month, -1) >= min);
  const canNext = !max || (collapsed ? addDays(to, 1) <= max : addMonths(month, 1) <= max);
  const nav = "grid h-10 w-10 place-items-center border border-line text-xl leading-none disabled:opacity-25";

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <button type="button" onClick={() => step(-1)} disabled={!canPrev} className={nav} aria-label={collapsed ? "Προηγούμενη εβδομάδα" : "Προηγούμενος μήνας"}>
          ‹
        </button>
        <p className="flex-1 text-center font-condensed text-xl font-extrabold uppercase tracking-wide">{monthTitle(collapsed ? cursor : month)}</p>
        <button type="button" onClick={() => step(1)} disabled={!canNext} className={nav} aria-label={collapsed ? "Επόμενη εβδομάδα" : "Επόμενος μήνας"}>
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {HEAD.map((h) => (
          <div key={h} aria-hidden className="pb-1 text-center text-base font-semibold uppercase tracking-[0.18em] text-fog">
            {h}
          </div>
        ))}
        {cells.map((d) => {
          const i = info?.(d) ?? {};
          const outside = !collapsed && d.slice(0, 7) !== month.slice(0, 7);
          const disabled = (min && d < min) || (max && d > max);
          const on = d === selected;
          const isToday = d === today;
          const lit = !on && highlight?.(d);
          return (
            <button
              key={d}
              type="button"
              disabled={Boolean(disabled)}
              onClick={() => onSelect(d)}
              aria-pressed={on}
              aria-label={`${formatDayMed(d)}${i.count ? `, ${i.count} ραντεβού` : ""}${i.off ? ", κλειστά" : ""}`}
              className={`relative flex ${compact ? "h-11" : "aspect-square"} flex-col items-center justify-center border ${
                on ? "border-fg bg-fg text-ink" : lit ? "border-fg/50 bg-white/15" : isToday ? "border-glow/70" : "border-line"
              } ${(outside || i.off) && !on ? "opacity-40" : ""} ${disabled ? "opacity-20" : ""}`}
            >
              <span
                className={`font-condensed ${compact ? "text-lg" : "text-xl"} font-extrabold leading-none tabular-nums ${
                  i.off && !on ? "text-fog/60 line-through" : isToday && !on ? "text-glow" : ""
                }`}
              >
                {Number(d.slice(8))}
              </span>
              {!!i.count && (
                <span aria-hidden className={`mt-0.5 text-base font-bold leading-none tabular-nums ${on ? "text-ink/70" : "text-glow"}`}>
                  {i.count}
                </span>
              )}
              {isToday && <span aria-hidden className={`absolute left-1 top-1 h-1 w-1 rounded-full ${on ? "bg-ink" : "bg-glow"}`} />}
            </button>
          );
        })}
      </div>
      {onToggle && (
        <button type="button" onClick={onToggle} className="mt-1 flex h-9 w-full items-center justify-center gap-2 text-base font-semibold uppercase tracking-[0.2em] text-fog">
          {collapsed ? "Όλος ο μήνας ▾" : "Μόνο η εβδομάδα ▴"}
        </button>
      )}
    </div>
  );
});
