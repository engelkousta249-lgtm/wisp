"use client";

import type { Service } from "@/lib/services";
import { formatPrice } from "@/lib/services";
import { PRESELECT_EVENT } from "@/components/booking/BookingWizard";
import { scrollToHash } from "@/lib/scroll";

/** Price-list row: inverts on hover; click pre-selects it in the booking wizard. */
export function ServiceRow({ s, index }: { s: Service; index: number }) {
  const book = () => {
    window.dispatchEvent(new CustomEvent(PRESELECT_EVENT, { detail: s.id }));
    scrollToHash("#booking");
  };
  return (
    <li className="group relative border-b border-line-dark">
      <button
        type="button"
        onClick={book}
        className="relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 overflow-hidden px-2 py-6 text-left sm:gap-x-8 sm:px-4 md:py-7"
      >
        {/* Accessible name = visible text + this hint (WCAG "label in name") */}
        <span className="sr-only">Κλείσε ραντεβού: </span>
        {/* ink wipe on hover/focus */}
        <span aria-hidden className="absolute inset-0 origin-bottom scale-y-0 bg-ink transition-transform duration-500 ease-[var(--ease-expo)] group-hover:scale-y-100 group-focus-visible:scale-y-100" />
        <span className="relative self-start pt-1.5 font-condensed text-sm tabular-nums text-fog-dark transition-colors duration-500 group-hover:text-fog">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="relative min-w-0">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-[clamp(1.9rem,4.6vw,3.4rem)] uppercase leading-[0.95] text-ink transition-colors duration-500 group-hover:text-fg">
              {s.name}
            </span>
            {s.popular && (
              <span className="bg-ink px-2 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-fg transition-colors duration-500 group-hover:bg-fg group-hover:text-ink">
                Δημοφιλές
              </span>
            )}
          </span>
          {(s.description || s.comboPrice) && (
            <span className="mt-1.5 block text-sm text-fog-dark transition-colors duration-500 group-hover:text-fog">
              {s.description}
              {s.description && s.comboPrice && " · "}
              {s.comboPrice?.label}
            </span>
          )}
        </span>
        <span className="relative flex items-center gap-4 text-right sm:gap-8">
          {/* fixed min width keeps the price column aligned across rows */}
          <span className="block min-w-[3.4rem] sm:min-w-[5.2rem]">
            <span className="block font-display text-[clamp(2rem,4.6vw,3.6rem)] leading-none text-ink transition-colors duration-500 group-hover:text-fg">
              {formatPrice(s.price)}
            </span>
            {s.priceSuffix && (
              <span className="block text-xs text-fog-dark transition-colors duration-500 group-hover:text-fog">{s.priceSuffix}</span>
            )}
          </span>
          <span aria-hidden className="hidden w-0 overflow-hidden whitespace-nowrap text-xs font-semibold uppercase tracking-[0.2em] text-glow opacity-0 transition-all duration-500 group-hover:w-24 group-hover:opacity-100 md:block">
            Κλείσε →
          </span>
        </span>
      </button>
    </li>
  );
}
