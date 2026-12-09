/**
 * Syncs lib/barbers.ts and lib/services.ts into Supabase (upsert by id).
 * Run after editing those files:   npm run seed
 * Barbers/services removed from the files are marked inactive (not deleted),
 * so past bookings that reference them stay valid.
 */
import { createClient } from "@supabase/supabase-js";
import { BARBERS } from "../lib/barbers";
import { SERVICES } from "../lib/services";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("✖ Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  const now = new Date().toISOString();

  const barbers = BARBERS.map((b, i) => ({
    id: b.id,
    name: b.name,
    role: b.role,
    specialty: b.specialty,
    work_days: b.workDays,
    active: true,
    sort: i,
    updated_at: now,
  }));
  const { error: e1 } = await db.from("barbers").upsert(barbers);
  if (e1) throw e1;
  await db.from("barbers").update({ active: false }).not("id", "in", `(${BARBERS.map((b) => `"${b.id}"`).join(",")})`);

  const services = SERVICES.map((s, i) => ({
    id: s.id,
    name: s.name,
    price: s.price,
    duration_min: s.duration,
    active: true,
    sort: i,
    updated_at: now,
  }));
  const { error: e2 } = await db.from("services").upsert(services);
  if (e2) throw e2;
  await db.from("services").update({ active: false }).not("id", "in", `(${SERVICES.map((s) => `"${s.id}"`).join(",")})`);

  console.log(`✔ Seeded ${barbers.length} barbers, ${services.length} services.`);
}

main().catch((e) => {
  console.error("✖ Seed failed:", e.message ?? e);
  process.exit(1);
});
