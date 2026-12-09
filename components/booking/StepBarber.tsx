"use client";

import Image from "next/image";
import { BARBERS, type Barber } from "@/lib/barbers";
import { WEEKDAY_SHORT } from "@/lib/hours";
import { ScissorsX } from "@/components/ui/Wordmark";

type Props = { available: string[]; value: string | null; onChange: (id: string) => void; barbers?: Barber[]; party?: number };

function Check({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`ml-auto grid h-6 w-6 shrink-0 place-items-center border transition-colors ${on ? "border-fg bg-fg text-ink" : "border-line-strong"}`}
    >
      {on && (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
    </span>
  );
}

const card = (on: boolean) =>
  `group flex w-full min-w-0 items-center gap-4 border p-4 text-left transition-all duration-300 ${
    on ? "border-fg bg-white/[0.06]" : "border-line hover:border-line-strong hover:bg-white/[0.03]"
  }`;

/** Only barbers working (and not fully booked) on the chosen day. */
export function StepBarber({ available, value, onChange, barbers = BARBERS, party = 1 }: Props) {
  const list = barbers.filter((b) => available.includes(b.id));
  return (
    <div role="radiogroup" aria-label="Κομμωτής" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <button type="button" role="radio" aria-checked={value === "any"} onClick={() => onChange("any")} className={card(value === "any")}>
        <span className="grid h-16 w-16 shrink-0 place-items-center border border-line bg-ink-3">
          <ScissorsX className="h-6 w-6 text-glow" />
        </span>
        <span className="min-w-0">
          <span className="block font-condensed text-2xl font-extrabold uppercase leading-none">Οποιοσδήποτε</span>
          <span className="mt-1 block text-sm text-fog">{party > 1 ? "Μαζί την ίδια ώρα, όπου γίνεται" : "Οι περισσότερες διαθέσιμες ώρες"}</span>
        </span>
        <Check on={value === "any"} />
      </button>
      {list.map((b) => (
        <button key={b.id} type="button" role="radio" aria-checked={value === b.id} onClick={() => onChange(b.id)} className={card(value === b.id)}>
          <span className="relative h-16 w-16 shrink-0 overflow-hidden bg-ink-3">
            <Image src={b.photo} alt="" fill sizes="64px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
          </span>
          <span className="min-w-0">
            <span className="block font-condensed text-2xl font-extrabold uppercase leading-none">{b.name}</span>
            <span className="mt-1 block truncate text-sm text-fog">{b.workDays.map((d) => WEEKDAY_SHORT[d]).join(" · ")}</span>
          </span>
          <Check on={value === b.id} />
        </button>
      ))}
    </div>
  );
}

export { Check };
