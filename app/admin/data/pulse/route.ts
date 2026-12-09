import { repo } from "@/lib/db";
import { guarded } from "../_json";

export const runtime = "nodejs";

/** Tiny change marker polled every minute: refetch only when it moves. */
export async function GET() {
  return guarded(async () => ({ stamp: await repo().changeStamp() }));
}
