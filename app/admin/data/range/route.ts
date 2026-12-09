import type { NextRequest } from "next/server";
import { getRangeData } from "@/lib/admin-data";
import { addDays, isValidDay } from "@/lib/time";
import { guarded } from "../_json";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const from = req.nextUrl.searchParams.get("from") ?? "";
  const to = req.nextUrl.searchParams.get("to") ?? "";
  if (!isValidDay(from) || !isValidDay(to) || to < from || to > addDays(from, 62)) return Response.json({ error: "range" }, { status: 400 });
  return guarded(() => getRangeData(from, to));
}
