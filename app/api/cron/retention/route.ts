import { NextResponse, type NextRequest } from "next/server";
import { repo } from "@/lib/db";
import { safeEqual } from "@/lib/security";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * GDPR retention, run daily by Vercel Cron (vercel.json): strips name, phone,
 * email and note from bookings older than 12 months. Vercel sends
 * "Authorization: Bearer $CRON_SECRET"; anything else gets 401.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const before = new Date();
  before.setUTCMonth(before.getUTCMonth() - 12);
  try {
    const n = await repo().anonymizeBefore(before.toISOString());
    console.info(`[retention] anonymized ${n} booking(s) before ${before.toISOString()}`);
    return NextResponse.json({ ok: true, anonymized: n, before: before.toISOString() });
  } catch (e) {
    console.error("[retention]", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
