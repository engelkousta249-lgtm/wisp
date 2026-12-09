import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/layout/LegalPage";
import { barberName, bookingWithGroup, canCustomerCancel } from "@/lib/booking";
import { planOf, planText } from "@/lib/group";
import { BOOKING, CONTACT } from "@/lib/config";
import { formatPrice } from "@/lib/services";
import { athensDay, athensTime, formatDayLong } from "@/lib/time";
import { cancelByToken } from "@/app/actions/cancel";

export const metadata: Metadata = { title: "Ακύρωση ραντεβού", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CancelPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  if (!/^[\w-]{16,64}$/.test(token)) notFound();
  const all = await bookingWithGroup(token);
  if (!all.length) notFound();
  const live = all.filter((x) => x.status !== "cancelled");
  // The whole group is one booking for the customer.
  const shown = live.length ? live : all;
  const b = { ...shown[0], status: live.length ? shown[0].status : ("cancelled" as const) };
  const party = shown.length;

  const start = new Date(b.startAt);
  const past = start.getTime() < Date.now();
  const allowed = live.length > 0 && live.every((x) => canCustomerCancel(x));

  return (
    <LegalPage title={b.status === "cancelled" ? "Ακυρώθηκε" : "Ακύρωση ραντεβού"}>
      <dl className="grid gap-px border border-line bg-line">
        {[
          ["Ημερομηνία", formatDayLong(athensDay(start))],
          ...(party > 1
            ? [
                ["Άτομα", String(party)],
                ["Ώρα", planText(planOf(shown), barberName)],
              ]
            : [
                ["Ώρα", athensTime(start)],
                ["Barber", barberName(b.barberId)],
              ]),
          ["Υπηρεσίες", shown.flatMap((x) => x.services.map((s) => s.name)).join(", ")],
          ["Σύνολο", formatPrice(shown.reduce((sum, x) => sum + x.totalPrice, 0))],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-6 bg-ink px-5 py-4">
            <dt className="text-xs uppercase tracking-[0.2em] text-fog">{k}</dt>
            <dd className={`text-right ${b.status === "cancelled" ? "line-through opacity-60" : ""}`}>{v}</dd>
          </div>
        ))}
      </dl>

      {b.status === "cancelled" ? (
        <p role="status" className="border border-line p-5">
          {sp.ok ? "Το ραντεβού σου ακυρώθηκε. Ευχαριστούμε που μας ενημέρωσες!" : "Αυτό το ραντεβού έχει ήδη ακυρωθεί."}{" "}
          <a href="/#booking">Κλείσε νέο ραντεβού →</a>
        </p>
      ) : past ? (
        <p className="border border-line p-5">Το ραντεβού αυτό έχει περάσει.</p>
      ) : allowed ? (
        <form action={cancelByToken} className="space-y-4">
          <input type="hidden" name="token" value={token} />
          <p>
            {party > 1 ? `Θέλεις σίγουρα να ακυρώσεις το ραντεβού και των ${party} ατόμων;` : "Θέλεις σίγουρα να ακυρώσεις;"} Η ώρα θα γίνει ξανά
            διαθέσιμη για άλλους.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="submit" className="min-h-12 bg-fg px-6 text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-ink hover:bg-white">
              Ναι, ακύρωση ραντεβού
            </button>
            <a href="/" className="inline-flex min-h-12 items-center justify-center border border-line-strong px-6 text-[0.8rem] font-semibold uppercase tracking-[0.16em] !no-underline">
              Όχι, κράτα το
            </a>
          </div>
        </form>
      ) : (
        <p role="alert" className="border border-line p-5">
          {sp.err === "late" ? "Δεν ήταν δυνατή η ακύρωση. " : ""}Η online ακύρωση γίνεται έως {BOOKING.cancelCutoffMin / 60}{" "}
          ώρες πριν. Τηλεφώνησέ μας στο <a href={`tel:${CONTACT.phoneLandline.tel}`}>{CONTACT.phoneLandline.display}</a>.
        </p>
      )}
    </LegalPage>
  );
}
