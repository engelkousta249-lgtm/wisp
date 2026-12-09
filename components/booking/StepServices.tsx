"use client";

import { useState } from "react";
import { computeTotals, formatPrice, priceInSelection, type Service } from "@/lib/services";
import { Check } from "./StepBarber";

type Props = {
  services: Service[];
  /** Services per person (length = party size). */
  value: string[][];
  onChange: (v: string[][]) => void;
  /** Same services for everyone (party > 1). */
  same: boolean;
  onSame: (same: boolean) => void;
};

/** Total for the whole party (combo prices applied per person). */
export const groupTotal = (people: string[][], services: Service[]) => people.reduce((s, ids) => s + computeTotals(ids, services).price, 0);

/** Multi-select per person with a running total. Prices only: every booking takes one 30′ slot. */
export function StepServices({ services, value, onChange, same, onSame }: Props) {
  const party = value.length;
  const [active, setActive] = useState(0);
  const who = same ? 0 : Math.min(active, party - 1);
  const ids = value[who] ?? [];
  const total = groupTotal(value, services);

  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id];
    onChange(same ? value.map(() => next) : value.map((v, i) => (i === who ? next : v)));
  };

  return (
    <div>
      {party > 1 && (
        <div className="mb-5 space-y-3">
          <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 border border-line px-4">
            <span className="font-medium">Ίδιο για όλους</span>
            <input
              type="checkbox"
              role="switch"
              checked={same}
              onChange={(e) => {
                onSame(e.target.checked);
                if (e.target.checked) onChange(value.map(() => value[who]));
              }}
              className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-white/15 transition-colors before:absolute before:top-1 before:left-1 before:h-5 before:w-5 before:rounded-full before:bg-fg before:transition-transform checked:bg-glow checked:before:translate-x-5 checked:before:bg-ink"
            />
          </label>
          {!same && (
            <div role="tablist" aria-label="Άτομο" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${party}, minmax(0, 1fr))` }}>
              {value.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={who === i}
                  onClick={() => setActive(i)}
                  className={`min-h-12 border px-2 text-sm font-semibold transition-colors ${who === i ? "border-fg bg-white/[0.08]" : "border-line text-fog hover:border-line-strong"}`}
                >
                  Άτομο {i + 1}
                  <span className="block text-xs font-normal text-fog">{p.length ? formatPrice(computeTotals(p, services).price) : "—"}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <ul className="divide-y divide-line border-y border-line" aria-label={party > 1 && !same ? `Υπηρεσίες · Άτομο ${who + 1}` : "Υπηρεσίες"}>
        {services.map((s) => {
          const on = ids.includes(s.id);
          const price = priceInSelection(s, on ? ids : [...ids, s.id]);
          const discounted = price !== s.price;
          return (
            <li key={s.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(s.id)}
                className={`flex w-full items-center gap-4 px-2 py-4 text-left transition-colors sm:px-4 ${on ? "bg-white/[0.05]" : "hover:bg-white/[0.025]"}`}
              >
                <Check on={on} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {s.name}
                    {s.popular && (
                      <span className="border border-glow/50 px-1.5 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-glow">Δημοφιλές</span>
                    )}
                  </span>
                  {(s.description || s.comboPrice) && (
                    <span className="mt-0.5 block text-sm text-fog">
                      {s.description}
                      {s.description && s.comboPrice && " · "}
                      {s.comboPrice?.label}
                    </span>
                  )}
                </span>
                <span className="text-right">
                  <span className="block font-condensed text-2xl font-extrabold leading-none">
                    {discounted && <s className="mr-1.5 text-base font-semibold text-fog">{formatPrice(s.price)}</s>}
                    {formatPrice(price)}
                  </span>
                  {s.priceSuffix && <span className="text-xs text-fog">{s.priceSuffix}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex items-center justify-between gap-4" aria-live="polite">
        <span className="text-sm text-fog">
          {party > 1
            ? same
              ? ids.length
                ? `${party} άτομα × ${formatPrice(computeTotals(ids, services).price)}`
                : "Διάλεξε τι θα κάνετε"
              : `${value.filter((p) => p.length).length} από ${party} άτομα έτοιμα`
            : ids.length
              ? `${ids.length} ${ids.length === 1 ? "υπηρεσία" : "υπηρεσίες"}`
              : "Διάλεξε μία ή περισσότερες"}
        </span>
        <span className="font-condensed text-3xl font-extrabold">
          <span className="mr-2 align-middle text-xs font-semibold uppercase tracking-[0.2em] text-fog">{party > 1 ? "Σύνολο παρέας" : "Σύνολο"}</span>
          {formatPrice(total)}
        </span>
      </div>
    </div>
  );
}
