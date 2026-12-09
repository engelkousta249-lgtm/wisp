import { hasSupabase } from "@/lib/db";
import { barberById } from "@/lib/barbers";
import { ADMIN_DAYS_AHEAD } from "@/lib/booking";
import { getDayData, getRangeData } from "@/lib/admin-data";
import { getEffective } from "@/lib/settings";
import { vapidPublicKey } from "@/lib/push";
import { addDays, addMonths, isValidDay, startOfMonth, startOfWeek, todayAthens } from "@/lib/time";
import { AdminApp } from "./AdminApp";
import { AdminHeader } from "./AdminHeader";

export const dynamic = "force-dynamic";

type SP = Promise<{ date?: string; barber?: string }>;

/**
 * One server round-trip (selected day, today, tomorrow and the month counts
 * in parallel). Everything after that runs in the browser.
 */
export default async function AdminPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const now = new Date();
  const today = todayAthens(now);
  const date = sp.date && isValidDay(sp.date) ? sp.date : today;
  const barber = sp.barber && barberById(sp.barber) ? sp.barber : "all";
  const m = startOfMonth(date);
  const from = startOfWeek(m);
  const to = addDays(startOfWeek(addDays(addMonths(m, 1), -1)), 6);
  const wanted = [...new Set([date, today, addDays(today, 1)])];

  try {
    const [days, range, eff] = await Promise.all([Promise.all(wanted.map(getDayData)), getRangeData(from, to), getEffective()]);
    return (
      <AdminApp
        initialDate={date}
        initialBarber={barber}
        serverNow={now.getTime()}
        days={days}
        range={range}
        maxDate={addDays(today, ADMIN_DAYS_AHEAD)}
        demo={!hasSupabase()}
        vapidKey={vapidPublicKey()}
        barbers={eff.barbers}
        services={eff.services}
        hours={eff.hours}
      />
    );
  } catch (e) {
    console.error("[admin] page", e);
    return (
      <main className="mx-auto max-w-6xl px-4 pt-2">
        <AdminHeader />
        <p className="mt-6 border border-danger/40 bg-danger/10 p-4 text-base text-danger">
          Πρόβλημα σύνδεσης με τη βάση. <a href="/admin" className="underline">Δοκίμασε ξανά</a>
        </p>
      </main>
    );
  }
}
