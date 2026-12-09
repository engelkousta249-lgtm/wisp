import { NextResponse } from "next/server";
import { hasSupabase, repo } from "@/lib/db";
import { pingSupabase } from "@/lib/db/supabase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Env vars the production site needs. Only presence is reported, never values. */
const REQUIRED = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "AUTH_SECRET", "ADMIN_PASSWORD"] as const;
// Without Resend, bookings still work; emails are just skipped.
const OPTIONAL = ["RESEND_API_KEY", "RESEND_FROM", "SHOP_EMAIL", "NEXT_PUBLIC_SITE_URL", "CRON_SECRET", "VAPID_PUBLIC_KEY"] as const;

const present = (keys: readonly string[]) => Object.fromEntries(keys.map((k) => [k, Boolean(process.env[k])]));

export async function GET() {
  let supabase: "ok" | "not_configured" | "error" = "not_configured";
  let dbMs: number | null = null;
  if (hasSupabase()) {
    try {
      // Warm-up (TLS/connection), then a timed round-trip = function↔DB latency.
      await pingSupabase();
      const t = performance.now();
      await pingSupabase();
      dbMs = Math.round(performance.now() - t);
      supabase = "ok";
    } catch (e) {
      console.error("[api/health] supabase ping failed:", e);
      supabase = "error";
    }
  }
  const env = present(REQUIRED);
  const ok = Object.values(env).every(Boolean) && supabase === "ok";
  return NextResponse.json(
    {
      ok,
      vercelEnv: process.env.VERCEL_ENV ?? "local",
      /** "memory" = demo store (never the real bookings). */
      mode: repo().mode,
      region: process.env.VERCEL_REGION ?? null,
      dbMs,
      env,
      optional: present(OPTIONAL),
      supabase,
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
