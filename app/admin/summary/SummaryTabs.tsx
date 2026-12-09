"use client";

import { useState } from "react";

/** Εβδομάδα / Μήνας switch (both rendered on the server). */
export function SummaryTabs({ week, month }: { week: React.ReactNode; month: React.ReactNode }) {
  const [tab, setTab] = useState<"week" | "month">("week");
  return (
    <>
      <div className="mt-3 grid grid-cols-2 gap-2" role="tablist">
        {(["week", "month"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`min-h-12 border text-base font-semibold ${tab === t ? "border-fg bg-fg text-ink" : "border-line text-fog"}`}
          >
            {t === "week" ? "Εβδομάδα" : "Μήνας"}
          </button>
        ))}
      </div>
      <div className="mt-4">{tab === "week" ? week : month}</div>
    </>
  );
}
