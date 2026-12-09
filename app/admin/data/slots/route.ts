import type { NextRequest } from "next/server";
import { getAdminGrid } from "@/lib/booking";
import { isValidDay } from "@/lib/time";
import { guarded } from "../_json";

export const runtime = "nodejs";

/**
 * The day's 30′ grid for the admin sheets (Νέο ραντεβού, Αλλαγή ώρας):
 * chairs used per barber per slot. The client seats the party with allocate().
 */
export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") ?? "";
  if (!isValidDay(date)) return Response.json({ error: "params" }, { status: 400 });
  return guarded(() => getAdminGrid(date));
}
