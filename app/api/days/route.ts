import { NextResponse, type NextRequest } from "next/server";
import { clampParty, getDayAvailability } from "@/lib/booking";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Short shared cache: a stale "free" slot can't double-book, because
// createGroupBooking re-checks and the DB function enforces capacity under a lock.
const CACHE = "public, s-maxage=10, stale-while-revalidate=20";

/** Bookable days in the window for ?party=N people, with the barbers that can take them. */
export async function GET(req: NextRequest) {
  try {
    const days = await getDayAvailability(clampParty(req.nextUrl.searchParams.get("party") ?? 1));
    return NextResponse.json({ days }, { headers: { "Cache-Control": CACHE } });
  } catch (e) {
    console.error("[api/days]", e);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
