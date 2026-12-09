import { getSummary, type SummaryPeriod } from "@/lib/admin-data";
import { getEffective } from "@/lib/settings";
import { vapidPublicKey } from "@/lib/push";
import { formatPrice } from "@/lib/services";
import { WEEKDAYS_LONG, formatDayAdmin, todayAthens } from "@/lib/time";
import { AdminHeader } from "../AdminHeader";
import { SummaryTabs } from "./SummaryTabs";

export const dynamic = "force-dynamic";

function Period({ p, prev, barbers }: { p: SummaryPeriod; prev: SummaryPeriod; barbers: { id: string; name: string }[] }) {
  const diff = p.revenue - prev.revenue;
  const max = Math.max(1, ...p.byWeekday);
  const busiest = p.byWeekday
    .map((n, d) => ({ n, d }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 2);
  return (
    <div className="space-y-4">
      <p className="text-fog">
        {formatDayAdmin(p.from)} – {formatDayAdmin(p.to)}
      </p>
      <section className="border border-line p-4">
        <h2 className="text-fog">Έσοδα (μόνο όσοι ήρθαν)</h2>
        <p className="mt-1 font-condensed text-5xl font-extrabold tabular-nums">{formatPrice(p.revenue)}</p>
        <p className="mt-1 text-fog">
          {p.completed} {p.completed === 1 ? "άτομο" : "άτομα"} · {diff === 0 ? "ίδια με πριν" : `${diff > 0 ? "+" : "−"}${formatPrice(Math.abs(diff))} από την προηγούμενη`}
        </p>
      </section>
      <div className="grid grid-cols-2 gap-2">
        {barbers.map((b) => (
          <section key={b.id} className="border border-line p-4">
            <h2 className="text-fog">{b.name}</h2>
            <p className="font-condensed text-4xl font-extrabold tabular-nums">{p.perBarber[b.id] ?? 0}</p>
          </section>
        ))}
        <section className="border border-line p-4">
          <h2 className="text-fog">Δεν ήρθαν</h2>
          <p className="font-condensed text-4xl font-extrabold tabular-nums">{p.noShows}</p>
        </section>
        <section className="border border-line p-4">
          <h2 className="text-fog">Ακυρώσεις</h2>
          <p className="font-condensed text-4xl font-extrabold tabular-nums">{p.cancelled}</p>
        </section>
      </div>
      <section className="border border-line p-4">
        <h2 className="text-fog">Πιο δημοφιλές</h2>
        <p className="mt-1 text-xl font-semibold">{p.topService ? `${p.topService.name} · ${p.topService.count}` : "—"}</p>
      </section>
      <section className="border border-line p-4">
        <h2 className="text-fog">Πιο γεμάτες μέρες</h2>
        <p className="mt-1 text-xl font-semibold">{busiest.length ? busiest.map((x) => WEEKDAYS_LONG[x.d]).join(", ") : "—"}</p>
        <ul className="mt-3 space-y-1.5" aria-label="Άτομα ανά μέρα">
          {p.byWeekday.map((n, d) =>
            n || [1, 2, 3, 4, 5].includes(d) ? (
              <li key={d} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2">
                <span className="text-fog">{WEEKDAYS_LONG[d]}</span>
                <span className="h-3 bg-white/[0.06]">
                  <span className="block h-full bg-fg/80" style={{ width: `${(n / max) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">{n}</span>
              </li>
            ) : null,
          )}
        </ul>
      </section>
    </div>
  );
}

export default async function SummaryPage() {
  const today = todayAthens();
  try {
    const [s, eff] = await Promise.all([getSummary(today), getEffective()]);
    const barbers = eff.barbers.map((b) => ({ id: b.id, name: b.name }));
    return (
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-2 text-base">
        <AdminHeader title="Σύνοψη" vapidKey={vapidPublicKey()} />
        <SummaryTabs
          week={<Period p={s.week} prev={s.prevWeek} barbers={barbers} />}
          month={<Period p={s.month} prev={s.prevMonth} barbers={barbers} />}
        />
      </main>
    );
  } catch (e) {
    console.error("[admin] summary", e);
    return (
      <main className="mx-auto max-w-3xl px-4 pt-2">
        <AdminHeader title="Σύνοψη" />
        <p className="mt-6 border border-danger/40 bg-danger/10 p-4 text-base text-danger">Πρόβλημα σύνδεσης με τη βάση. Δοκίμασε ξανά.</p>
      </main>
    );
  }
}
