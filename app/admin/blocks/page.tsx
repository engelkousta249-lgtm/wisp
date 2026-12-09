import { getUpcomingBlocks } from "@/lib/admin-data";
import { getEffective } from "@/lib/settings";
import { vapidPublicKey } from "@/lib/push";
import { todayAthens } from "@/lib/time";
import { AdminHeader } from "../AdminHeader";
import { Blocks } from "./Blocks";

export const dynamic = "force-dynamic";

export default async function BlocksPage() {
  const today = todayAthens();
  try {
    const [blocks, eff] = await Promise.all([getUpcomingBlocks(today), getEffective()]);
    return <Blocks initial={blocks} today={today} barbers={eff.barbers} vapidKey={vapidPublicKey()} />;
  } catch (e) {
    console.error("[admin] blocks", e);
    return (
      <main className="mx-auto max-w-3xl px-4 pt-2">
        <AdminHeader title="Ρεπό & κλείσιμο" />
        <p className="mt-6 border border-danger/40 bg-danger/10 p-4 text-base text-danger">Πρόβλημα σύνδεσης με τη βάση. Δοκίμασε ξανά.</p>
      </main>
    );
  }
}
