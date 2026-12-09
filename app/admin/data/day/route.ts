import type { NextRequest } from "next/server";
import { getDayData } from "@/lib/admin-data";
import { isValidDay } from "@/lib/time";
import { guarded } from "../_json";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") ?? "";
  if (!isValidDay(date)) return Response.json({ error: "date" }, { status: 400 });
  return guarded(() => getDayData(date));
}
