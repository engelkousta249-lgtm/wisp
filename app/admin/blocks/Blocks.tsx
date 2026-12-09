"use client";

import { useState } from "react";
import type { Barber } from "@/lib/barbers";
import { addDays, athensDay, athensTime, formatDayAdmin } from "@/lib/time";
import type { Block } from "@/lib/types";
import { createBlockAdmin, deleteBlockAdmin } from "../actions";
import { AdminHeader } from "../AdminHeader";
import { BlockSheet, type BlockInput } from "../BlockSheet";
import { Confirm, ToastProvider, barberDot, primary, useToast } from "../ui";

type Props = { initial: Block[]; today: string; barbers: Barber[]; vapidKey: string | null };

export function Blocks(props: Props) {
  return (
    <ToastProvider>
      <List {...props} />
    </ToastProvider>
  );
}

/** "Όλη μέρα" or "14:00–15:00" (blocks are stored per day). */
function span(b: Block) {
  const s = new Date(b.startAt), e = new Date(b.endAt);
  const day = athensDay(s);
  const wholeDay = athensTime(s) === "00:00" && athensDay(e) === addDays(day, 1) && athensTime(e) === "00:00";
  return { day, label: wholeDay ? "Όλη μέρα" : `${athensTime(s)}–${athensTime(e) === "00:00" ? "24:00" : athensTime(e)}` };
}

function List({ initial, today, barbers, vapidKey }: Props) {
  const toast = useToast();
  const [blocks, setBlocks] = useState(initial);
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<Block | null>(null);

  const add = async (input: BlockInput) => {
    setOpen(false);
    const res = await createBlockAdmin(input);
    if (!res.ok) return toast(res.error, "error");
    setBlocks((all) => [...all, ...res.data].sort((a, b) => a.startAt.localeCompare(b.startAt)));
    toast("✓ Αποθηκεύτηκε");
  };
  const remove = async (b: Block) => {
    setDel(null);
    const before = blocks;
    setBlocks((all) => all.filter((x) => x.id !== b.id));
    const res = await deleteBlockAdmin(b.id);
    if (!res.ok) {
      setBlocks(before);
      toast(res.error, "error");
    } else toast("Άνοιξε ξανά");
  };

  const byDay = new Map<string, Block[]>();
  for (const b of blocks) {
    const d = span(b).day;
    (byDay.get(d) ?? byDay.set(d, []).get(d)!).push(b);
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-2 text-base">
      <AdminHeader title="Ρεπό & κλείσιμο" vapidKey={vapidKey} />
      <p className="mt-3 text-base text-fog">Κλειστές ώρες φαίνονται γκρι («κλειστό») στο πρόγραμμα και δεν κλείνονται online.</p>
      <button type="button" onClick={() => setOpen(true)} className={`${primary} mt-3 w-full`}>
        + Νέο ρεπό / κλείσιμο
      </button>

      {byDay.size === 0 ? (
        <p className="mt-6 border border-line p-6 text-center text-fog">Κανένα ρεπό ή κλείσιμο τους επόμενους μήνες.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {[...byDay.entries()].map(([d, list]) => (
            <li key={d} className="border border-line">
              <h2 className="border-b border-line px-4 py-2 text-lg font-semibold">
                {formatDayAdmin(d)}
                {d === today && <span className="ml-2 text-accent">· Σήμερα</span>}
              </h2>
              <ul className="divide-y divide-line">
                {list.map((b) => {
                  const i = barbers.findIndex((x) => x.id === b.barberId);
                  return (
                    <li key={b.id} className="flex min-h-14 items-center gap-3 px-4">
                      <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${b.barberId ? barberDot(i) : "border border-fog"}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{b.barberId ? (barbers[i]?.name ?? b.barberId) : "Όλο το κατάστημα"}</span>
                        <span className="block text-fog">
                          {span(b).label}
                          {b.reason && ` · ${b.reason}`}
                        </span>
                      </span>
                      <button type="button" onClick={() => setDel(b)} className="min-h-11 border border-line px-3 text-fog">
                        Άνοιγμα
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}

      {open && <BlockSheet initialDate={today} today={today} defaultBarber="all" onClose={() => setOpen(false)} onSubmit={add} />}
      {del && (
        <Confirm
          text="Να ανοίξει ξανά αυτή η ώρα;"
          detail={`${formatDayAdmin(span(del).day)} · ${span(del).label}`}
          yes="Ναι, άνοιγμα"
          onYes={() => remove(del)}
          onNo={() => setDel(null)}
        />
      )}
    </main>
  );
}
