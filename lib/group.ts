/** Group (party) helpers shared by the site, the admin and the emails. Pure. */
import type { PlanItem } from "./availability";
import { athensTime } from "./time";

/** One entry per person, in order: person 1 (the contact) takes the first chair. */
export const seatsOf = (plan: PlanItem[]) => plan.flatMap((p) => Array.from({ length: p.count }, () => ({ time: p.time, barberId: p.barberId })));

const people = (n: number) => `${n} ${n === 1 ? "άτομο" : "άτομα"}`;

/**
 * "Ελάτε και οι 2 στις 09:00 · Κώστας", or
 * "09:00 · 2 άτομα (Κώστας) — 09:30 · 1 άτομο (Κώστας)".
 */
export function planText(plan: PlanItem[], name: (barberId: string) => string): string {
  if (!plan.length) return "";
  const party = plan.reduce((s, p) => s + p.count, 0);
  const times = [...new Set(plan.map((p) => p.time))];
  if (times.length === 1) {
    const who = plan.length === 1 ? name(plan[0].barberId) : plan.map((p) => `${name(p.barberId)} (${p.count})`).join(", ");
    return party === 1 ? `${times[0]} · ${who}` : `Ελάτε ${party === 2 ? "και οι δύο" : `και οι ${party}`} στις ${times[0]} · ${who}`;
  }
  return times
    .map((t) => {
      const at = plan.filter((p) => p.time === t);
      const n = at.reduce((s, p) => s + p.count, 0);
      return `${t} · ${people(n)} (${at.map((p) => name(p.barberId)).join(", ")})`;
    })
    .join(" — ");
}

export const personLabel = (i: number, name?: string) => (name?.trim() ? name.trim() : `Άτομο ${i + 1}`);

/** Seating plan rebuilt from stored rows (success screen, emails, admin). */
export function planOf(bookings: { startAt: string; barberId: string }[]): PlanItem[] {
  const out: PlanItem[] = [];
  for (const b of [...bookings].sort((x, y) => x.startAt.localeCompare(y.startAt))) {
    const time = athensTime(new Date(b.startAt));
    const hit = out.find((p) => p.time === time && p.barberId === b.barberId);
    if (hit) hit.count++;
    else out.push({ time, barberId: b.barberId, count: 1 });
  }
  return out;
}
