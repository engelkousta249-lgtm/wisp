import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSlots } from "@/lib/booking";
import { BARBERS } from "@/lib/barbers";
import { MAX_PARTY_SIZE } from "@/lib/config";
import { isValidDay } from "@/lib/time";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Short shared cache: a stale "free" slot can't double-book, because
// createGroupBooking re-checks and the DB function enforces capacity under a lock.
const CACHE = "public, s-maxage=10, stale-while-revalidate=20";

const query = z.object({
  date: z.string().refine(isValidDay),
  barber: z.enum(["any", ...BARBERS.map((b) => b.id)] as [string, ...string[]]),
  party: z.coerce.number().int().min(1).max(MAX_PARTY_SIZE).default(1),
});

/**
 * Start times where the whole party fits (server-computed), each with the
 * seating plan and the places left in that slot ("1 θέση").
 */
export async function GET(req: NextRequest) {
  const parsed = query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  try {
    const { date, barber, party } = parsed.data;
    const slots = await getSlots(date, barber, party);
    return NextResponse.json(
      { slots },
      { headers: { "Cache-Control": CACHE } },
    );
  } catch (e) {
    console.error("[api/slots]", e);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
