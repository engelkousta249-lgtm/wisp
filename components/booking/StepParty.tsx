"use client";

import { MAX_PARTY_SIZE } from "@/lib/config";

type Props = { value: number; onChange: (n: number) => void };

const HINT: Record<number, string> = { 1: "Μόνο εγώ", 2: "Με φίλο ή γιο", 3: "Παρέα", 4: "Όλη η παρέα" };

/** Step 1: how many people. Big targets, one tap moves on. */
export function StepParty({ value, onChange }: Props) {
  return (
    <div>
      <div role="radiogroup" aria-label="Πόσα άτομα" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: MAX_PARTY_SIZE }, (_, i) => i + 1).map((n) => {
          const on = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(n)}
              className={`flex min-h-28 flex-col items-center justify-center gap-1 border transition-all duration-200 ${
                on ? "border-fg bg-fg text-ink shadow-[0_0_30px_-4px_rgb(var(--glow-rgb)/0.55)]" : "border-line hover:border-fg hover:bg-white/5"
              }`}
            >
              <span className="font-display text-5xl leading-none tabular-nums">{n}</span>
              <span className={`text-sm ${on ? "text-ink/70" : "text-fog"}`}>{n === 1 ? "άτομο" : "άτομα"}</span>
              <span className={`text-xs ${on ? "text-ink/60" : "text-fog/70"}`}>{HINT[n]}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-5 text-sm text-fog">Για παρέα κλείνουμε ώρες τη μία μετά την άλλη, ώστε να είστε όλοι μαζί.</p>
    </div>
  );
}
