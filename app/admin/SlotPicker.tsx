"use client";

import { useEffect, useState } from "react";
import { allocate, type GridRow } from "@/lib/availability";
import { SLOT_CAPACITY_PER_BARBER } from "@/lib/config";

export type GridData = { grid: GridRow[]; load: Record<string, number> };

const cache = new Map<string, { at: number; data: Promise<GridData | null> }>();

/** The day's grid (chairs per barber per slot), cached for 20s per day. */
export function fetchGrid(date: string, fresh = false): Promise<GridData | null> {
  const hit = cache.get(date);
  if (hit && !fresh && Date.now() - hit.at < 20_000) return hit.data;
  const data = fetch(`/admin/data/slots?date=${date}`, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<GridData>) : null))
    .catch(() => null);
  cache.set(date, { at: Date.now(), data });
  return data;
}
export const dropGrid = (date?: string) => (date ? cache.delete(date) : cache.clear());

type Props = {
  date: string;
  /** "any" or a barber id. */
  choice: string;
  party: number;
  value: string | null;
  /** full = the party doesn't fit (2/2): the caller asks before overbooking. */
  onPick: (time: string, full: boolean) => void;
  /** Αλλαγή ώρας: the booking being moved doesn't count against its own slot. */
  exclude?: { time: string; barberId: string };
};

/** Every slot of the day with "0/2 · 1/2 · 2/2"; tap a full one to overbook. */
export function SlotPicker({ date, choice, party, value, onPick, exclude }: Props) {
  const [data, setData] = useState<GridData | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    setData(undefined);
    void fetchGrid(date, true).then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [date]);

  if (data === undefined)
    return (
      <div className="grid grid-cols-4 gap-2" aria-busy="true" aria-label="Φόρτωση ωρών">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse bg-white/[0.05]" />
        ))}
      </div>
    );
  if (!data) return <p className="text-base text-danger">Δεν φόρτωσαν οι ώρες. Κλείσε και ξανάνοιξε.</p>;

  // The moved booking frees its own chair.
  const grid = exclude
    ? data.grid.map((r) => {
        const c = r.barbers[exclude.barberId];
        if (r.time !== exclude.time || !c) return r;
        const used = Math.max(0, c.used - 1);
        return { ...r, barbers: { ...r.barbers, [exclude.barberId]: { ...c, used, free: c.open ? SLOT_CAPACITY_PER_BARBER - used : 0 } } };
      })
    : data.grid;

  const rows = grid.filter((r) => Object.values(r.barbers).some((c) => c.open || c.used > 0));
  if (!rows.length) return <p className="text-base text-fog">Καμία ώρα αυτή τη μέρα (κλειστά ή πέρασε).</p>;

  return (
    <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Ώρα">
      {rows.map((r) => {
        const ids = choice === "any" ? Object.keys(r.barbers) : [choice];
        const cells = ids.map((id) => r.barbers[id]).filter(Boolean);
        const open = cells.some((c) => c.open);
        const used = cells.reduce((s, c) => s + c.used, 0);
        const cap = cells.length * SLOT_CAPACITY_PER_BARBER;
        const fits = open && allocate(grid, r.time, party, choice, data.load) !== null;
        const blocked = cells.length > 0 && cells.every((c) => c.blocked);
        if (!cells.length) return null;
        const on = value === r.time;
        return (
          <button
            key={r.time}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={blocked}
            onClick={() => onPick(r.time, !fits)}
            aria-label={`${r.time}, ${used} από ${cap}${blocked ? ", κλειστό" : !fits ? ", γεμάτο" : ""}`}
            className={`flex h-16 flex-col items-center justify-center border tabular-nums ${
              on ? "border-accent bg-accent text-ink" : blocked ? "border-line text-fog/40" : fits ? "border-line-strong active:bg-white/5" : "border-line bg-white/[0.03] text-fog"
            }`}
          >
            <span className="font-condensed text-xl font-extrabold leading-none">{r.time}</span>
            <span className={`mt-1 text-base leading-none ${on ? "text-ink/70" : fits ? "text-fog" : ""}`}>{blocked ? "κλειστό" : `${used}/${cap}`}</span>
          </button>
        );
      })}
    </div>
  );
}
