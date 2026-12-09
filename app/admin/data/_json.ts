import "server-only";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-guard";

/** JSON GET endpoints for the admin client (fetch, parallel, not queued like server actions). */
export async function guarded<T>(fn: () => Promise<T>) {
  if (!(await isAdmin())) return NextResponse.json({ error: "auth" }, { status: 401 });
  try {
    return NextResponse.json(await fn(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    console.error("[admin data]", e);
    return NextResponse.json({ error: "db" }, { status: 503 });
  }
}
