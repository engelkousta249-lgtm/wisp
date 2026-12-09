"use client";

import { memo, useState } from "react";
import type { Barber } from "@/lib/barbers";
import { groupDay, phaseOf, type SlotLine } from "@/lib/admin-day";
import { SLOT_CAPACITY_PER_BARBER } from "@/lib/config";
import { displayName } from "@/lib/booking-public";
import { formatPrice } from "@/lib/services";
import { athensTime } from "@/lib/time";
import type { AdminBooking, Block } from "@/lib/types";
import { barberDot } from "./ui";

type Props = {
  lines: SlotLine[];
  bookings: AdminBooking[];
  blocks: Block[];
  barbers: Barber[];
  nowMs: number;
  /** Barber chips: null = everyone. */
  filter: string | null;
  onOpen: (b: AdminBooking) => void;
  onAdd: (time: string, barberId: string | null) => void;
  onAddNew: () => void;
};

const hhmm = (iso: string) => athensTime(new Date(iso));
const services = (b: AdminBooking) => b.services.map((s) => s.name).join(" + ");

/** "Ομάδα · 3": people of the same group still on the day (not cancelled). */
function groupSizes(bookings: AdminBooking[]) {
  const m = new Map<string, number>();
  for (const b of bookings) if (b.groupId && b.status !== "cancelled") m.set(b.groupId, (m.get(b.groupId) ?? 0) + 1);
  return m;
}

/** Name in the list: a group's unnamed extras read "Νίκος · Άτομο 2". */
export const rowName = (b: AdminBooking) =>
  b.personLabel && b.personLabel !== "Άτομο 1" ? `${displayName(b.firstName, b.lastName)} · ${b.personLabel}` : displayName(b.firstName, b.lastName);

function GroupBadge({ n }: { n?: number }) {
  if (!n || n < 2) return null;
  return <span className="shrink-0 border border-line-strong px-2 py-0.5 text-base leading-tight text-fg/80">Ομάδα · {n}</span>;
}

/** Why a slot is closed (block reason), for the grey rows. */
function closedReason(line: SlotLine, blocks: Block[]) {
  const b = blocks.find((x) => Date.parse(x.startAt) <= line.startMs && Date.parse(x.endAt) > line.startMs);
  return b?.reason ? `κλειστό · ${b.reason}` : "κλειστό";
}

export const Schedule = memo(function Schedule({ lines, bookings, blocks, barbers, nowMs, filter, onOpen, onAdd, onAddNew }: Props) {
  const idx = new Map(barbers.map((b, i) => [b.id, i]));
  const name = (id: string) => barbers.find((b) => b.id === id)?.name ?? id;
  const sizes = groupSizes(bookings);
  const shown = filter ? bookings.filter((b) => b.barberId === filter) : bookings;
  const g = groupDay(shown, nowMs);
  const fullBarbers = (l: SlotLine) => Object.entries(l.cells).filter(([, c]) => c.working && c.used >= SLOT_CAPACITY_PER_BARBER).map(([id]) => id);
  const hasFree = (l: SlotLine) => Object.values(l.cells).some((c) => c.working && !c.blocked && c.used < SLOT_CAPACITY_PER_BARBER);
  const isNow = (l: SlotLine) => l.startMs <= nowMs && nowMs < l.startMs + 30 * 60_000;

  if (!lines.length && !g.done.length && !g.cancelled.length)
    return (
      <div className="mt-4 border border-line p-6 text-center text-lg text-fog">
        Κλειστά αυτή τη μέρα.
      </div>
    );

  return (
    <>
      {/* ─── Phone: notebook list ─────────────────────────────────────── */}
      <ol className="mt-3 border-t border-line md:hidden" aria-label="Ραντεβού ανά ώρα">
        {lines.map((l) => {
          const full = fullBarbers(l);
          const open = hasFree(l);
          const now = isNow(l);
          return (
            <li key={l.time} className={`grid grid-cols-[4.5rem_1fr] border-b border-line ${l.closed ? "bg-white/[0.03]" : ""}`}>
              <button
                type="button"
                disabled={!open}
                onClick={() => onAdd(l.time, filter)}
                className="flex min-h-14 flex-col items-start justify-center gap-1 py-2 pr-2 text-left disabled:cursor-default"
                aria-label={open ? `Νέο ραντεβού στις ${l.time}` : l.time}
              >
                <span className={`font-condensed text-xl font-extrabold tabular-nums leading-none ${now ? "text-accent" : l.closed ? "text-fog/60" : ""}`}>{l.time}</span>
                {full.map((id) => (
                  <span key={id} className="flex items-center gap-1 text-base leading-none text-fog">
                    <span className={`h-2 w-2 rounded-full ${barberDot(idx.get(id) ?? 0)}`} />
                    2/2
                  </span>
                ))}
              </button>
              <div className="min-w-0 py-1">
                {l.closed ? (
                  <p className="flex min-h-12 items-center text-base text-fog/70">{closedReason(l, blocks)}</p>
                ) : l.items.length ? (
                  l.items.map((b) => (
                    <button key={b.id} type="button" onClick={() => onOpen(b)} className={`flex min-h-12 w-full items-center gap-3 text-left active:bg-white/5 ${b.pending ? "opacity-60" : ""}`}>
                      <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${barberDot(idx.get(b.barberId) ?? 0)}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[1.125rem] font-semibold leading-tight">{displayName(b.firstName, b.lastName)}</span>
                        <span className="block truncate text-base leading-tight text-fog">
                          {b.personLabel && b.personLabel !== "Άτομο 1" && `${b.personLabel} · `}
                          {services(b)}
                          {!filter && ` · ${name(b.barberId)}`}
                        </span>
                      </span>
                      <GroupBadge n={b.groupId ? sizes.get(b.groupId) : undefined} />
                    </button>
                  ))
                ) : (
                  <button type="button" onClick={() => onAdd(l.time, filter)} className="flex min-h-12 w-full items-center text-base text-fog/40 active:bg-white/5">
                    ελεύθερο
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {/* ─── Desktop: table grouped by slot ────────────────────────────── */}
      <div className="mt-4 hidden border border-line md:block">
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <h2 className="text-lg font-semibold">Πρόγραμμα</h2>
          <button type="button" onClick={onAddNew} className="flex min-h-11 items-center gap-2 bg-accent px-4 text-base font-bold text-ink">
            + Νέο ραντεβού
          </button>
        </div>
        <table className="w-full text-left text-base">
          <thead className="text-fog">
            <tr className="border-b border-line">
              <th className="w-24 px-4 py-2 font-semibold">Ώρα</th>
              <th className="w-36 px-2 py-2 font-semibold">Κουρέας</th>
              <th className="px-2 py-2 font-semibold">Πελάτης</th>
              <th className="px-2 py-2 font-semibold">Υπηρεσία</th>
              <th className="w-24 px-4 py-2 text-right font-semibold">Τιμή</th>
            </tr>
          </thead>
          {lines.map((l) => {
            const full = fullBarbers(l);
            const now = isNow(l);
            const rows = l.items;
            return (
              <tbody key={l.time} className={`border-b border-line ${l.closed ? "bg-white/[0.03]" : ""}`}>
                {l.closed || !rows.length ? (
                  <tr>
                    <td className={`px-4 py-2.5 font-condensed text-xl font-extrabold tabular-nums ${now ? "text-accent" : l.closed ? "text-fog/60" : ""}`}>{l.time}</td>
                    <td colSpan={4} className="px-2 py-1">
                      {l.closed ? (
                        <span className="text-fog/70">{closedReason(l, blocks)}</span>
                      ) : (
                        <button type="button" onClick={() => onAdd(l.time, filter)} className="min-h-11 w-full text-left text-fog/40 hover:text-fog">
                          ελεύθερο
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  rows.map((b, i) => (
                    <tr key={b.id} onClick={() => onOpen(b)} className={`cursor-pointer hover:bg-white/[0.04] ${b.pending ? "opacity-60" : ""}`}>
                      {i === 0 && (
                        <td rowSpan={rows.length} className="px-4 py-2.5 align-top">
                          <span className={`block font-condensed text-xl font-extrabold tabular-nums ${now ? "text-accent" : ""}`}>{l.time}</span>
                          {full.length > 0 && <span className="text-fog">(2/2)</span>}
                        </td>
                      )}
                      <td className="px-2 py-2.5">
                        <span className="flex items-center gap-2">
                          <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${barberDot(idx.get(b.barberId) ?? 0)}`} />
                          {name(b.barberId)}
                        </span>
                      </td>
                      <td className="px-2 py-2.5">
                        <span className="flex items-center gap-2">
                          <span className="text-[1.125rem] font-semibold">{rowName(b)}</span>
                          <GroupBadge n={b.groupId ? sizes.get(b.groupId) : undefined} />
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-fg/80">{services(b)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatPrice(b.totalPrice)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            );
          })}
        </table>
      </div>

      <Collapsed title="Ολοκληρώθηκαν" list={g.done} nowMs={nowMs} onOpen={onOpen} name={name} idx={idx} />
      <Collapsed title="Ακυρωμένα" list={g.cancelled} nowMs={nowMs} onOpen={onOpen} name={name} idx={idx} />
    </>
  );
});

function Collapsed({
  title,
  list,
  nowMs,
  onOpen,
  name,
  idx,
}: {
  title: string;
  list: AdminBooking[];
  nowMs: number;
  onOpen: (b: AdminBooking) => void;
  name: (id: string) => string;
  idx: Map<string, number>;
}) {
  const [open, setOpen] = useState(false);
  if (!list.length) return null;
  return (
    <section className="mt-3 border border-line">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-12 w-full items-center justify-between px-4 text-base font-semibold">
        <span>
          {title} ({list.length})
        </span>
        <span aria-hidden className="text-fog">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open && (
        <ul className="divide-y divide-line border-t border-line">
          {list.map((b) => {
            const p = phaseOf(b, nowMs);
            return (
              <li key={b.id}>
                <button type="button" onClick={() => onOpen(b)} className="flex min-h-12 w-full items-center gap-3 px-4 text-left active:bg-white/5">
                  <span className="w-14 font-condensed text-lg font-extrabold tabular-nums text-fog">{hhmm(b.startAt)}</span>
                  <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${barberDot(idx.get(b.barberId) ?? 0)}`} />
                  <span className={`min-w-0 flex-1 truncate text-base ${p === "cancelled" ? "text-fog line-through" : ""}`}>
                    {rowName(b)} · {name(b.barberId)}
                  </span>
                  <span className="shrink-0 text-base text-fog">{p === "noshow" ? "Δεν ήρθε" : p === "cancelled" ? "" : formatPrice(b.totalPrice)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
