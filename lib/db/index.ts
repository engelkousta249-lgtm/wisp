import "server-only";
import type { Repo } from "./repo";
import { memoryRepo } from "./memory";
import { supabaseRepo } from "./supabase";

/** Read at call time (not module load) so it always reflects the runtime env. */
export const hasSupabase = () => !forceMemory() && Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * WISP_FORCE_MEMORY=1 keeps a preview deployment off the real database
 * (Vercel previews share the production Supabase keys). Ignored in production.
 */
export const forceMemory = () => process.env.WISP_FORCE_MEMORY === "1" && process.env.VERCEL_ENV !== "production";

let warned = false;

/**
 * Supabase when configured, otherwise the in-memory DEMO store.
 * On a Vercel *production* deployment, missing Supabase env is a hard error,
 * so real customers' bookings are never kept in volatile memory.
 */
export function repo(): Repo {
  if (hasSupabase()) return supabaseRepo;
  if (process.env.VERCEL_ENV === "production") {
    const missing = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"].filter((k) => !process.env[k]);
    throw new Error(`Supabase env missing in production: ${missing.join(", ")}. Add it in Vercel → Settings → Environment Variables and redeploy.`);
  }
  if (!warned) {
    warned = true;
    console.warn("⚠ WISP: Supabase env missing → DEMO MODE (in-memory bookings, lost on restart).");
  }
  return memoryRepo;
}
