"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { DayAvailability } from "@/lib/types";
import { addDays, formatDayLong, formatMonth, startOfWeek, todayAthens } from "@/lib/time";

const HEAD = ["Δε", "Τρ", "Τε", "Πε", "Πα", "Σα", "Κυ"];
const MONTH_SHORT = ["Ιαν", "Φεβ", "Μαρ", "Απρ", "Μαΐ", "Ιουν", "Ιουλ", "Αυγ", "Σεπ", "Οκτ", "Νοε", "Δεκ"];

type Props = {
  days: DayAvailability[];
  value: string | null;
  onChange: (date: string) => void;
};

/**
 * Monday-first grid of the booking window. Roving tabindex: one Tab stop,
 * arrow keys move between bookable days (←→ ±1, ↑↓ ±7), Home/End.
 */
export function Calendar({ days, value, onChange }: Props) {
  const first = days[0].date;
  const last = days[days.length - 1].date;
  const today = todayAthens();
  const avail = useMemo(() => new Map(days.map((d) => [d.date, d.any])), [days]);
  const enabled = (d: string) => avail.get(d) === true;
  const firstEnabled = days.find((d) => d.any)?.date ?? first;
  const [focus, setFocus] = useState(value ?? firstEnabled);
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const cells = useMemo(() => {
    const out: string[] = [];
    for (let d = startOfWeek(first); d <= addDays(startOfWeek(last), 6); d = addDays(d, 1)) out.push(d);
    return out;
  }, [first, last]);

  const m1 = formatMonth(first);
  const m2 = formatMonth(last);
  const title = m1 === m2 ? m1 : `${m1.split(" ")[0]} – ${m2}`;

  const move = (from: string, step: number) => {
    for (let d = addDays(from, step), i = 0; d >= first && d <= last && i < 40; d = addDays(d, step), i++) {
      if (enabled(d)) return d;
    }
    return from;
  };

  const onKey = (e: KeyboardEvent, d: string) => {
    const map: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 };
    let next: string | null = null;
    if (e.key in map) next = move(d, map[e.key]);
    if (e.key === "Home") next = firstEnabled;
    if (e.key === "End") next = [...days].reverse().find((x) => x.any)?.date ?? d;
    if (next) {
      e.preventDefault();
      setFocus(next);
      refs.current.get(next)?.focus();
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <p className="font-condensed text-2xl font-extrabold uppercase tracking-wide">{title}</p>
        <p className="text-xs text-fog">Έως {days.length} μέρες μπροστά</p>
      </div>
      <div role="group" aria-label="Ημερολόγιο κρατήσεων: βέλη για μετακίνηση" className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {HEAD.map((h) => (
          <div key={h} aria-hidden className="pb-2 text-center text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-fog">
            {h}
          </div>
        ))}
        {cells.map((d) => {
          const inWindow = d >= first && d <= last;
          const ok = enabled(d);
          const selected = value === d;
          const dayNum = Number(d.slice(8));
          const month = Number(d.slice(5, 7)) - 1;
          if (!inWindow) return <div key={d} aria-hidden className="aspect-square" />;
          return (
            <div key={d}>
              <button
                ref={(el) => {
                  if (el) refs.current.set(d, el);
                }}
                type="button"
                disabled={!ok}
                tabIndex={d === focus ? 0 : -1}
                aria-pressed={selected}
                aria-label={`${formatDayLong(d)}${ok ? "" : ", μη διαθέσιμη"}`}
                onClick={() => {
                  setFocus(d);
                  onChange(d);
                }}
                onKeyDown={(e) => onKey(e, d)}
                className={`relative flex aspect-square w-full flex-col items-center justify-center border text-sm transition-all duration-300 ${
                  selected
                    ? "border-fg bg-fg text-ink shadow-[0_0_30px_-4px_rgb(var(--glow-rgb)/0.55)]"
                    : ok
                      ? "border-line hover:border-fg hover:bg-white/5"
                      : "border-transparent text-fog/40 line-through"
                }`}
              >
                {dayNum === 1 && (
                  <span className={`absolute top-1 text-[0.55rem] uppercase tracking-wider ${selected ? "text-ink/70" : "text-fog"}`}>
                    {MONTH_SHORT[month]}
                  </span>
                )}
                <span className="font-condensed text-xl font-extrabold leading-none sm:text-2xl">{dayNum}</span>
                {d === today && (
                  <>
                    {/* dot on phones (cells are too narrow for the word) */}
                    <span aria-hidden className={`absolute bottom-1.5 h-1 w-1 rounded-full sm:hidden ${selected ? "bg-ink" : "bg-glow"}`} />
                    <span className={`absolute bottom-1 hidden text-[0.55rem] uppercase tracking-wider sm:block ${selected ? "text-ink/70" : "text-glow"}`}>
                      Σήμερα
                    </span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
