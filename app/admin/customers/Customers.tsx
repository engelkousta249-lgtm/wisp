"use client";

import { memo, useDeferredValue, useMemo, useState } from "react";
import { BARBERS } from "@/lib/barbers";
import { formatPrice } from "@/lib/services";
import { formatDayMed } from "@/lib/time";
import type { Customer } from "@/lib/admin-data";
import { setCustomerBlocked } from "../actions";
import { AdminHeader } from "../AdminHeader";
import { ToastProvider, useToast } from "../ui";

/** Lowercase, no accents, so "γιωργος" finds "Γιώργος". */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const fmtPhone = (p: string) => p.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");
/** "8 Δεκ" this year, "8 Δεκ 2025" otherwise. */
const shortDay = (d: string) => (d.slice(0, 4) === String(new Date().getFullYear()) ? formatDayMed(d).replace(/ \d{4}$/, "") : formatDayMed(d));
const STATUS = { done: "Ήρθε", upcoming: "Επόμενο", noshow: "Δεν ήρθε", cancelled: "Ακυρώθηκε" } as const;

export function Customers({ initial }: { initial: Customer[] }) {
  return (
    <ToastProvider>
      <List initial={initial} />
    </ToastProvider>
  );
}

function List({ initial }: { initial: Customer[] }) {
  const toast = useToast();
  const [customers, setCustomers] = useState(initial);
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [open, setOpen] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const f = fold(dq.trim());
    const digits = dq.replace(/\D/g, "");
    if (!f) return customers;
    return customers.filter((c) => fold(c.name).includes(f) || (digits.length >= 2 && c.phone.includes(digits)));
  }, [customers, dq]);

  const toggleBlock = async (c: Customer) => {
    const next = !c.blocked;
    setCustomers((all) => all.map((x) => (x.phone === c.phone ? { ...x, blocked: next } : x)));
    const res = await setCustomerBlocked(c.phone, next);
    if (!res.ok) {
      setCustomers((all) => all.map((x) => (x.phone === c.phone ? { ...x, blocked: !next } : x)));
      return toast(res.error, "error");
    }
    toast(next ? `${c.name}: μπλοκαρίστηκε για online κρατήσεις` : `${c.name}: ξεμπλοκαρίστηκε`);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-3">
      <AdminHeader title="Πελάτες" />
      <div className="sticky top-0 z-10 -mx-4 bg-ink px-4 pb-2 pt-4">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Αναζήτηση: όνομα ή τηλέφωνο"
          aria-label="Αναζήτηση πελάτη"
          className="h-12 w-full border border-line bg-ink-2 px-4 text-base outline-none placeholder:text-fog focus:border-fg"
        />
        <p className="mt-2 text-base text-fog">
          {filtered.length} {filtered.length === 1 ? "πελάτης" : "πελάτες"}
          {q && ` από ${customers.length}`}
        </p>
      </div>
      {filtered.length === 0 ? (
        <p className="mt-6 border border-line p-6 text-center text-base text-fog">{customers.length ? "Κανένα αποτέλεσμα." : "Δεν υπάρχουν ακόμα πελάτες με τηλέφωνο."}</p>
      ) : (
        <ul className="divide-y divide-line border border-line">
          {filtered.slice(0, 200).map((c) => (
            <Row key={c.phone} c={c} open={open === c.phone} onToggle={() => setOpen((o) => (o === c.phone ? null : c.phone))} onBlock={toggleBlock} />
          ))}
        </ul>
      )}
    </main>
  );
}

const Row = memo(function Row({ c, open, onToggle, onBlock }: { c: Customer; open: boolean; onToggle: () => void; onBlock: (c: Customer) => void }) {
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-3 text-left active:bg-white/[0.04]">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold">{c.name}</span>
            {c.blocked && <span className="shrink-0 border border-danger/50 px-1.5 text-base font-bold uppercase tracking-[0.14em] text-danger">Μπλοκ</span>}
            {c.noShows > 0 && <span className="shrink-0 text-base font-semibold text-danger">{c.noShows}× δεν ήρθε</span>}
          </span>
          <span className="block truncate text-base text-fog tabular-nums">
            {fmtPhone(c.phone)} ·{" "}
            {c.visits || !c.upcoming ? `${c.visits} ${c.visits === 1 ? "επίσκεψη" : "επισκέψεις"}` : "νέος πελάτης"}
            {c.lastVisit && <> · τελευταία {shortDay(c.lastVisit)}</>}
          </span>
        </span>
        <span className="shrink-0 text-fog" aria-hidden>
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-line/60 bg-white/[0.02] px-3 py-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-base">
            <Stat k="Επισκέψεις" v={String(c.visits)} />
            <Stat k="Τελευταία" v={c.lastVisit ? formatDayMed(c.lastVisit) : "—"} />
            <Stat k="Συνήθως" v={c.usual ?? "—"} />
            <Stat k="Δεν ήρθε" v={String(c.noShows)} danger={c.noShows > 0} />
            {c.upcoming > 0 && <Stat k="Επόμενα" v={String(c.upcoming)} />}
            {c.cancellations > 0 && <Stat k="Ακυρώσεις" v={String(c.cancellations)} />}
          </dl>
          <div className="flex flex-wrap items-center gap-2">
            <a href={`tel:+30${c.phone}`} className="inline-flex h-11 items-center border border-line-strong px-4 text-base font-semibold tabular-nums">
              ☎ {fmtPhone(c.phone)}
            </a>
            <label className="ml-auto flex h-11 cursor-pointer items-center gap-3 text-base">
              <span className={c.blocked ? "text-danger" : "text-fog"}>Μπλοκ πελάτη</span>
              <button
                type="button"
                role="switch"
                aria-checked={c.blocked}
                onClick={() => onBlock(c)}
                className={`relative h-7 w-12 rounded-full border ${c.blocked ? "border-danger bg-danger/30" : "border-line-strong bg-white/5"}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform duration-150 ${c.blocked ? "translate-x-[1.35rem] bg-danger" : "translate-x-0.5 bg-fog"}`} />
              </button>
            </label>
          </div>
          {c.blocked && <p className="text-base text-fog">Δεν μπορεί να κλείσει online. Βλέπει μήνυμα να τηλεφωνήσει στο κατάστημα.</p>}
          {c.history.length > 0 && (
            <div>
              <p className="mb-1 text-base font-semibold uppercase tracking-[0.2em] text-fog">Ιστορικό</p>
              <ul className="divide-y divide-line/60 border-y border-line/60">
                {c.history.map((h) => (
                  <li key={h.id} className="flex items-baseline gap-3 py-2 text-base">
                    <span className="shrink-0 whitespace-nowrap tabular-nums text-fog">
                      {shortDay(h.date)} <span className="text-fg/80">{h.time}</span>
                    </span>
                    <span className={`min-w-0 flex-1 truncate ${h.status === "cancelled" || h.status === "noshow" ? "text-fog line-through" : ""}`}>
                      {h.services} · {BARBERS.find((b) => b.id === h.barberId)?.name}
                    </span>
                    <span className={`shrink-0 text-base ${h.status === "noshow" ? "text-danger" : h.status === "upcoming" ? "text-glow" : "text-fog"}`}>
                      {h.status === "done" ? formatPrice(h.price) : STATUS[h.status]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </li>
  );
});

function Stat({ k, v, danger }: { k: string; v: string; danger?: boolean }) {
  return (
    <div>
      <dt className="text-base uppercase tracking-[0.18em] text-fog">{k}</dt>
      <dd className={`truncate ${danger ? "text-danger" : ""}`}>{v}</dd>
    </div>
  );
}
