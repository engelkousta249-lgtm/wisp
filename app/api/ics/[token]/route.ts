import { barberName, bookingWithGroup } from "@/lib/booking";
import { bookingIcs } from "@/lib/ics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** "Προσθήκη στο ημερολόγιο": .ics for a booking, addressed by its secret token. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[\w-]{16,64}$/.test(token)) return new Response("Not found", { status: 404 });
  const all = (await bookingWithGroup(token)).filter((b) => b.status === "confirmed");
  if (!all.length) return new Response("Not found", { status: 404 });
  return new Response(bookingIcs(all, barberName), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wisp-rantevou.ics"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
