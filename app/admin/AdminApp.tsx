"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Barber } from "@/lib/barbers";
import type { HOURS } from "@/lib/config";
import { daySlots, freePlaces, inLabel, isDayOff, nextBooking, peopleCount } from "@/lib/admin-day";
import { computeTotals, type Service } from "@/lib/services";
import { displayName } from "@/lib/booking-public";
import { addDays, addMonths, athensTime, athensToUtc, formatDayAdmin, startOfMonth, startOfWeek, todayAthens } from "@/lib/time";
import type { DayData, RangeData } from "@/lib/admin-data";
import type { AdminBooking } from "@/lib/types";
import { cancelBookingAdmin, cancelGroupAdmin, createBookingAdmin, deleteBookingAdmin, moveBookingAdmin, setStatusAdmin } from "./actions";
import { AdminHeader } from "./AdminHeader";
import type { DetailHandlers } from "./BookingDetails";
import { MonthCalendar, type DayInfo } from "./MonthCalendar";
import type { NewBookingInput } from "./NewBooking";
import { NotifyCard, chime, registerAdminSW, setAppBadge, unlockAudio } from "./Notifications";
import { Schedule, rowName } from "./Schedule";
import { dropGrid, fetchGrid } from "./SlotPicker";
import { ToastProvider, barberDot, useToast } from "./ui";

// Sheets: separate chunks loaded when the browser is idle. Not next/dynamic:
// a suspending lazy component makes React hold the first open ~300ms.
type SheetMods = { NewBooking: typeof import("./NewBooking").NewBooking; BookingDetails: typeof import("./BookingDetails").BookingDetails };
let sheetMods: Promise<SheetMods> | null = null;
const loadSheets = () =>
  (sheetMods ??= Promise.all([import("./NewBooking"), import("./BookingDetails")]).then(([a, b]) => ({ NewBooking: a.NewBooking, BookingDetails: b.BookingDetails })));

type Props = {
  initialDate: string;
  initialBarber: string;
  serverNow: number;
  days: DayData[];
  range: RangeData;
  maxDate: string;
  demo: boolean;
  vapidKey: string | null;
  barbers: Barber[];
  services: Service[];
  hours: typeof HOURS;
};

export function AdminApp(props: Props) {
  return (
    <ToastProvider>
      <App {...props} />
    </ToastProvider>
  );
}

const hhmm = (iso: string) => athensTime(new Date(iso));
/** Month grid (whole weeks) around a day: what one /range request covers. */
const gridOf = (day: string) => {
  const m = startOfMonth(day);
  return { from: startOfWeek(m), to: addDays(startOfWeek(addDays(addMonths(m, 1), -1)), 6) };
};

/** Keep unchanged rows as the same objects, so memoized rows don't re-render. */
function mergeDay(old: DayData | undefined, fresh: DayData): DayData {
  if (!old) return fresh;
  const keep = <T extends { id: string }>(prev: T[], next: T[]) => {
    const byId = new Map(prev.map((x) => [x.id, x]));
    return next.map((x) => {
      const o = byId.get(x.id);
      return o && JSON.stringify(o) === JSON.stringify(x) ? o : x;
    });
  };
  return { date: fresh.date, bookings: keep(old.bookings, fresh.bookings), blocks: keep(old.blocks, fresh.blocks) };
}

async function getJSON<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: "no-store" });
    // Expired session: the middleware redirects data requests to the login page.
    if (r.status === 401 || (r.redirected && r.url.includes("/admin/login"))) {
      location.href = "/admin/login";
      return null;
    }
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

type SheetState = null | { kind: "new"; time: string | null; barber: string | null } | { kind: "details"; id: string };

function App({ initialDate, initialBarber, serverNow, days: initialDays, range, maxDate, demo, vapidKey, barbers, services, hours }: Props) {
  const toast = useToast();
  const [now, setNow] = useState(() => new Date(serverNow));
  const today = todayAthens(now);
  const tomorrow = addDays(today, 1);
  const nowMs = now.getTime();
  const [date, setDate] = useState(initialDate);
  const [filter, setFilter] = useState<string | null>(initialBarber === "all" ? null : initialBarber);
  const [days, setDays] = useState<Record<string, DayData>>(() => Object.fromEntries(initialDays.map((d) => [d.date, d])));
  const [ranges, setRanges] = useState<RangeData[]>([range]);
  const [cursor, setCursor] = useState(initialDate);
  const [calOpen, setCalOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [unseen, setUnseen] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const [mods, setMods] = useState<SheetMods | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const openSheet = (s: Exclude<SheetState, null>) => {
    if (mods) return setSheet(s);
    void loadSheets().then((m) => {
      setMods(m);
      setSheet(s);
    });
  };

  const dateRef = useRef(date);
  dateRef.current = date;
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;
  const inflight = useRef(new Map<string, Promise<unknown>>());
  const stamp = useRef<string | null>(null);

  // ─── Data loading (GET, parallel, deduped) ──────────────────────────────
  const loadDay = useCallback((d: string) => {
    const key = `day:${d}`;
    if (inflight.current.has(key)) return inflight.current.get(key)!;
    const p = getJSON<DayData>(`/admin/data/day?date=${d}`).then((data) => {
      inflight.current.delete(key);
      if (data) {
        setDays((all) => ({ ...all, [d]: mergeDay(all[d], data) }));
        setFailed((f) => (f === d ? null : f));
      } else if (d === dateRef.current) setFailed(d);
    });
    inflight.current.set(key, p);
    return p;
  }, []);

  const loadRange = useCallback((around: string) => {
    const { from, to } = gridOf(around);
    const key = `range:${from}`;
    if (inflight.current.has(key)) return inflight.current.get(key)!;
    const p = getJSON<RangeData>(`/admin/data/range?from=${from}&to=${to}`).then((data) => {
      inflight.current.delete(key);
      if (data) setRanges((all) => [data, ...all.filter((r) => r.from !== data.from)].slice(0, 6));
    });
    inflight.current.set(key, p);
    return p;
  }, []);

  // Selected day + today + tomorrow (counters, next card); neighbours when idle.
  useEffect(() => {
    for (const d of [date, today, tomorrow]) if (!days[d]) void loadDay(d);
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    idle(() => {
      for (const d of [addDays(date, 1), addDays(date, -1)]) if (!days[d]) void loadDay(d);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, today]);

  // Month counts for the calendar (only while it is open).
  useEffect(() => {
    if (!calOpen) return;
    const { from, to } = gridOf(cursor);
    if (!ranges.some((r) => r.from <= from && to <= r.to)) void loadRange(cursor);
  }, [cursor, calOpen, ranges, loadRange]);

  // ─── Live: minute clock + change polling + push messages ─────────────────
  const pulse = useCallback(
    async (silent = false) => {
      const r = await getJSON<{ stamp: string }>("/admin/data/pulse");
      if (!r) return;
      const prev = stamp.current;
      stamp.current = r.stamp;
      if (prev === null || prev === r.stamp) return;
      // Something changed elsewhere: refetch what is on screen, drop the rest.
      const keep = new Set([dateRef.current, todayAthens(), addDays(todayAthens(), 1)]);
      setDays((all) => Object.fromEntries(Object.entries(all).filter(([k]) => keep.has(k))));
      for (const d of keep) void loadDay(d);
      dropGrid();
      setRanges([]);
      void loadRange(cursorRef.current);
      if (silent) return;
      chime("new");
      setUnseen((u) => {
        setAppBadge(u + 1);
        return u + 1;
      });
      toast("Άλλαξε κάτι στο πρόγραμμα", "info");
    },
    [loadDay, loadRange, toast],
  );

  useEffect(() => {
    setNow(new Date());
    void pulse(true);
    let iv: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      setNow(new Date());
      void pulse();
    };
    // Align to the minute: past bookings leave the list right after their slot.
    const to = setTimeout(() => {
      tick();
      iv = setInterval(tick, 60_000);
    }, 60_000 - (Date.now() % 60_000) + 500);
    const onVisible = () => document.visibilityState === "visible" && tick();
    const onMsg = (e: MessageEvent) => e.data?.type === "wisp-push" && void pulse();
    document.addEventListener("visibilitychange", onVisible);
    navigator.serviceWorker?.addEventListener("message", onMsg);
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    void registerAdminSW();
    (window.requestIdleCallback ?? setTimeout)(() => {
      void loadSheets().then(setMods);
      void fetchGrid(dateRef.current);
    });
    return () => {
      clearTimeout(to);
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker?.removeEventListener("message", onMsg);
    };
  }, [pulse]);

  // ─── Navigation (no server round-trip; URL kept in sync) ─────────────────
  const syncUrl = (d: string, b: string | null) => {
    const q = new URLSearchParams({ date: d });
    if (b) q.set("barber", b);
    window.history.replaceState(null, "", `/admin?${q}`);
  };
  const selectDay = useCallback(
    (d: string) => {
      setDate(d);
      setCursor(d);
      syncUrl(d, filter);
    },
    [filter],
  );
  const selectFilter = (b: string | null) => {
    setFilter(b);
    syncUrl(date, b);
  };

  const info = useCallback(
    (d: string): DayInfo => {
      const r = ranges.find((x) => x.from <= d && d <= x.to);
      const shown = filter ? barbers.filter((b) => b.id === filter) : barbers;
      const count = r ? shown.reduce((s, b) => s + (r.counts[d]?.[b.id] ?? 0), 0) : 0;
      return { count, off: shown.every((b) => isDayOff(b, d, r?.blocks ?? [], hours)) };
    },
    [ranges, filter, barbers, hours],
  );

  // ─── Derived: slot lines, counters, next ─────────────────────────────────
  const data = days[date];
  const lines = useMemo(
    () => (data ? daySlots({ date, bookings: data.bookings, blocks: data.blocks, nowMs, barbers, hours, barberFilter: filter }) : []),
    [data, date, nowMs, barbers, hours, filter],
  );
  const freeToday = useMemo(
    () => (data ? freePlaces(daySlots({ date, bookings: data.bookings, blocks: data.blocks, nowMs, barbers, hours }), nowMs) : null),
    [data, date, nowMs, barbers, hours],
  );
  const countToday = days[today] ? peopleCount(days[today].bookings) : null;
  const countTomorrow = days[tomorrow] ? peopleCount(days[tomorrow].bookings) : null;
  const next = days[today] ? nextBooking(days[today].bookings, nowMs) : null;
  const firstTomorrow = days[tomorrow] ? nextBooking(days[tomorrow].bookings, 0) : null;
  const barberIdx = (id: string) => Math.max(0, barbers.findIndex((b) => b.id === id));
  const barberName = (id: string) => barbers.find((b) => b.id === id)?.name ?? id;

  // ─── Mutations: optimistic, reverted on failure ─────────────────────────
  const dayOf = (b: AdminBooking) => Object.keys(days).find((d) => days[d].bookings.some((x) => x.id === b.id)) ?? date;
  const patchDay = (d: string, fn: (x: DayData) => DayData) => setDays((all) => (all[d] ? { ...all, [d]: fn(all[d]) } : all));
  const replace = (d: string, id: string, next: AdminBooking | null) =>
    patchDay(d, (x) => ({ ...x, bookings: next ? x.bookings.map((b) => (b.id === id ? next : b)) : x.bookings.filter((b) => b.id !== id) }));
  const settle = (d?: string) => {
    void pulse(true);
    dropGrid(d);
    if (calOpen) void loadRange(cursorRef.current);
  };

  const ops = useRef<DetailHandlers>(null!);
  ops.current = {
    status: async (b, to) => {
      const d = dayOf(b);
      replace(d, b.id, { ...b, status: to });
      const res = await setStatusAdmin(b.id, to);
      if (!res.ok) {
        replace(d, b.id, b);
        return toast(res.error, "error");
      }
      replace(d, b.id, res.data);
      if (to !== "confirmed") toast(to === "completed" ? `✓ Ήρθε: ${rowName(b)}` : `Δεν ήρθε: ${rowName(b)}`);
      settle(d);
    },
    cancel: async (b, scope, notify) => {
      const d = dayOf(b);
      const snapshot = days[d];
      const ids = scope === "group" && b.groupId ? days[d].bookings.filter((x) => x.groupId === b.groupId && x.status === "confirmed").map((x) => x.id) : [b.id];
      patchDay(d, (x) => ({ ...x, bookings: x.bookings.map((y) => (ids.includes(y.id) ? { ...y, status: "cancelled" } : y)) }));
      setSheet(null);
      const res = scope === "group" && b.groupId ? await cancelGroupAdmin(b.groupId, notify) : await cancelBookingAdmin(b.id, notify);
      if (!res.ok) {
        patchDay(d, () => snapshot);
        return toast(res.error, "error");
      }
      const list = Array.isArray(res.data) ? res.data : [res.data];
      patchDay(d, (x) => ({ ...x, bookings: x.bookings.map((y) => list.find((n) => n.id === y.id) ?? y) }));
      toast(`Ακυρώθηκε: ${displayName(b.firstName, b.lastName)} · ${hhmm(b.startAt)}${list.length > 1 ? ` (${list.length} άτομα)` : ""}`);
      settle(d);
    },
    move: async (b, toDate, time, barberId, force) => {
      const d = dayOf(b);
      const res = await moveBookingAdmin(b.id, toDate, time, barberId, force);
      if (!res.ok) {
        if (res.full) return "full";
        toast(res.error, "error");
        return "error";
      }
      if (toDate === d) replace(d, b.id, res.data);
      else {
        replace(d, b.id, null);
        if (days[toDate]) patchDay(toDate, (x) => ({ ...x, bookings: [...x.bookings, res.data] }));
      }
      toast(`✓ ${rowName(b)} → ${toDate === d ? "" : `${formatDayAdmin(toDate)} `}${time} · ${barberName(barberId)}`);
      settle(d);
      dropGrid(toDate);
      return "ok";
    },
    remove: async (b) => {
      const d = dayOf(b);
      replace(d, b.id, null);
      setSheet(null);
      const res = await deleteBookingAdmin(b.id);
      if (!res.ok) {
        replace(d, b.id, b);
        patchDay(d, (x) => ({ ...x, bookings: x.bookings.some((y) => y.id === b.id) ? x.bookings : [...x.bookings, b] }));
        return toast(res.error, "error");
      }
      toast(`Διαγράφηκε: ${rowName(b)}`);
      settle(d);
    },
  };
  const handlers = useMemo<DetailHandlers>(
    () => ({
      status: (...a) => ops.current.status(...a),
      cancel: (...a) => ops.current.cancel(...a),
      move: (...a) => ops.current.move(...a),
      remove: (...a) => ops.current.remove(...a),
    }),
    [],
  );

  const createBooking = async (input: NewBookingInput) => {
    setSheet(null);
    const d = input.date;
    if (d !== date) selectDay(d);
    const totals = computeTotals(input.serviceIds, services);
    const start = athensToUtc(d, input.time);
    const temps: AdminBooking[] = Array.from({ length: input.party }, (_, i) => ({
      id: `tmp-${Date.now()}-${i}`,
      barberId: input.barberId === "any" ? barbers[0].id : input.barberId,
      services: totals.items.map((s) => ({ id: s.id, name: s.name, price: s.finalPrice, duration: s.duration })),
      startAt: start.toISOString(),
      endAt: new Date(start.getTime() + 30 * 60_000).toISOString(),
      totalPrice: totals.price,
      firstName: input.firstName,
      lastName: null,
      phone: input.phone || null,
      email: null,
      note: input.note || null,
      status: "confirmed",
      groupId: input.party > 1 ? "tmp" : null,
      personLabel: input.party > 1 ? `Άτομο ${i + 1}` : null,
      createdAt: new Date().toISOString(),
      pending: true,
    }));
    const tmpIds = new Set(temps.map((t) => t.id));
    if (days[d]) patchDay(d, (x) => ({ ...x, bookings: [...x.bookings, ...temps] }));
    else setDays((all) => ({ ...all, [d]: { date: d, bookings: temps, blocks: [] } }));
    const res = await createBookingAdmin(input);
    const dropTemps = () => patchDay(d, (x) => ({ ...x, bookings: x.bookings.filter((b) => !tmpIds.has(b.id)) }));
    if (!res.ok) {
      dropTemps();
      const fe = res.fieldErrors && Object.values(res.fieldErrors).flat()[0];
      return toast(fe ? `${res.error} ${fe}` : res.error, "error");
    }
    patchDay(d, (x) => ({ ...x, bookings: [...x.bookings.filter((b) => !tmpIds.has(b.id)), ...res.bookings] }));
    const who = [...new Set(res.bookings.map((b) => barberName(b.barberId)))].join(", ");
    toast(`✓ Κλείστηκε: ${input.firstName}${input.party > 1 ? ` (${input.party} άτομα)` : ""} · ${input.time} · ${who}`);
    settle(d);
    if (!days[d]) void loadDay(d);
  };

  const detail = sheet?.kind === "details" ? Object.values(days).flatMap((x) => x.bookings).find((b) => b.id === sheet.id) : undefined;
  const detailGroup = detail?.groupId
    ? (days[dayOf(detail)]?.bookings ?? []).filter((b) => b.groupId === detail.groupId).sort((a, b) => a.startAt.localeCompare(b.startAt) || (a.personLabel ?? "").localeCompare(b.personLabel ?? ""))
    : detail
      ? [detail]
      : [];

  const openDetails = useCallback((b: AdminBooking) => openSheet({ kind: "details", id: b.id }), // eslint-disable-next-line react-hooks/exhaustive-deps
  [mods]);
  const openNew = useCallback((time: string | null = null, barber: string | null = null) => openSheet({ kind: "new", time, barber }), // eslint-disable-next-line react-hooks/exhaustive-deps
  [mods]);

  // ─── Pieces ─────────────────────────────────────────────────────────────
  const counter = (labelText: string, value: number | null, on: boolean, onClick: () => void, hint?: string) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`flex min-h-[5.5rem] flex-col justify-between border p-3 text-left active:bg-white/5 ${on ? "border-fg" : "border-line"}`}
    >
      <span className="text-base font-semibold leading-tight text-fog">{labelText}</span>
      {value === null ? (
        <span className="mt-1 h-9 w-10 animate-pulse bg-white/[0.06]" />
      ) : (
        <span className="font-condensed text-4xl font-extrabold leading-none tabular-nums">{value}</span>
      )}
      {hint && <span className="sr-only">{hint}</span>}
    </button>
  );

  const counters = (
    <div className="grid grid-cols-3 gap-2">
      {counter("ΣΗΜΕΡΑ", countToday, date === today, () => selectDay(today), "άτομα σήμερα")}
      {counter("ΑΥΡΙΟ", countTomorrow, date === tomorrow, () => selectDay(tomorrow), "άτομα αύριο")}
      {counter("ΕΛΕΥΘΕΡΕΣ ΘΕΣΕΙΣ", freeToday, false, () => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), `θέσεις ${formatDayAdmin(date)}`)}
    </div>
  );

  const nextCard = (
    <section aria-label="Επόμενο ραντεβού" className="border border-accent/50 bg-accent/[0.06] p-4">
      <h2 className="text-base font-semibold text-accent">ΕΠΟΜΕΝΟ ΡΑΝΤΕΒΟΥ</h2>
      {!days[today] ? (
        <div className="mt-3 h-24 animate-pulse bg-white/[0.05]" />
      ) : next ? (
        <div className="mt-2 flex items-center gap-4">
          <button type="button" onClick={() => openDetails(next)} className="min-w-0 flex-1 text-left">
            <span className="flex items-baseline gap-3">
              <span className="font-condensed text-5xl font-extrabold leading-none tabular-nums">{hhmm(next.startAt)}</span>
              <span className="text-lg font-semibold text-accent">{inLabel(Date.parse(next.startAt), nowMs)}</span>
            </span>
            <span className="mt-2 block truncate text-xl font-semibold">{rowName(next)}</span>
            <span className="flex items-center gap-2 truncate text-base text-fog">
              <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${barberDot(barberIdx(next.barberId))}`} />
              {next.services.map((s) => s.name).join(" + ")} · {barberName(next.barberId)}
            </span>
          </button>
          {next.phone && (
            <a href={`tel:${next.phone}`} aria-label={`Κλήση ${rowName(next)}`} className="grid h-16 w-16 shrink-0 place-items-center bg-accent text-3xl text-ink">
              📞
            </a>
          )}
        </div>
      ) : (
        <p className="mt-2 text-lg">
          Τέλος για σήμερα 👌
          {firstTomorrow && (
            <button type="button" onClick={() => selectDay(tomorrow)} className="block text-left text-base text-fog">
              Αύριο πρώτο: {hhmm(firstTomorrow.startAt)} {rowName(firstTomorrow)}
            </button>
          )}
        </p>
      )}
    </section>
  );

  const calendar = (
    <MonthCalendar selected={date} today={today} cursor={cursor} onCursor={setCursor} onSelect={selectDay} info={info} max={maxDate} />
  );

  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-2 text-base md:px-8">
      <AdminHeader
        unseen={unseen}
        vapidKey={vapidKey}
        onBell={() => {
          setUnseen(0);
          setAppBadge(0);
        }}
      />
      <NotifyCard vapidKey={vapidKey} />

      {demo && <p className="mt-3 border border-line-strong p-3 text-base text-fog">DEMO: χωρίς βάση, δοκιμαστικά δεδομένα στη μνήμη.</p>}

      {/* Phone: counters → next → calendar → list. ≥768px: counters / calendar + next / table. */}
      <div className="mt-3">{counters}</div>
      <div className="mt-3 md:grid md:grid-cols-2 md:gap-4">
        <div className="hidden md:block md:border md:border-line md:p-3">{calendar}</div>
        <div>{nextCard}</div>
      </div>

      <div ref={listRef} className="scroll-mt-2">
        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={() => selectDay(addDays(date, -1))} className="grid h-12 w-11 place-items-center border border-line text-2xl" aria-label="Προηγούμενη μέρα">
            ‹
          </button>
          <h1 className="min-w-0 flex-1 text-center text-xl font-semibold">
            {formatDayAdmin(date)}
            {date === today && <span className="ml-2 text-accent">· Σήμερα</span>}
            {date === tomorrow && <span className="ml-2 text-fog">· Αύριο</span>}
          </h1>
          <button type="button" onClick={() => selectDay(addDays(date, 1))} className="grid h-12 w-11 place-items-center border border-line text-2xl" aria-label="Επόμενη μέρα">
            ›
          </button>
        </div>

        <div className="mt-2 md:hidden">
          <button
            type="button"
            onClick={() => {
              setCalOpen((o) => !o);
              setCursor(date);
            }}
            aria-expanded={calOpen}
            className="flex min-h-11 w-full items-center justify-center gap-2 text-base font-semibold text-fog"
          >
            Ημερολόγιο {calOpen ? "▴" : "▾"}
          </button>
          {calOpen && <div className="mt-1">{calendar}</div>}
        </div>

        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto" role="tablist" aria-label="Κουρέας">
          {[{ id: null as string | null, name: "ΟΛΟΙ" }, ...barbers.map((b) => ({ id: b.id as string | null, name: b.name.toUpperCase() }))].map((b) => (
            <button
              key={b.id ?? "all"}
              type="button"
              role="tab"
              aria-selected={filter === b.id}
              onClick={() => selectFilter(b.id)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 border px-4 text-base font-semibold ${filter === b.id ? "border-fg bg-fg text-ink" : "border-line text-fog"}`}
            >
              {b.id && <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${barberDot(barberIdx(b.id))}`} />}
              {b.name}
            </button>
          ))}
        </div>

        {data ? (
          <Schedule
            lines={lines}
            bookings={data.bookings}
            blocks={data.blocks}
            barbers={barbers}
            nowMs={nowMs}
            filter={filter}
            onOpen={openDetails}
            onAdd={(t, b) => openNew(t, b)}
            onAddNew={() => openNew()}
          />
        ) : failed === date ? (
          <div className="mt-6 border border-line p-5 text-center text-base text-fog">
            Πρόβλημα σύνδεσης.{" "}
            <button type="button" onClick={() => loadDay(date)} className="min-h-11 text-fg underline">
              Δοκίμασε ξανά
            </button>
          </div>
        ) : (
          <ListSkeleton />
        )}
      </div>

      {/* Floating + (phones; the desktop table has its own button) */}
      <button
        type="button"
        onClick={() => openNew()}
        aria-label="Νέο ραντεβού"
        className="fixed right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 grid h-16 w-16 place-items-center rounded-full bg-accent text-4xl font-light leading-none text-ink shadow-[0_8px_24px_rgb(0_0_0/0.5)] md:hidden"
      >
        +
      </button>

      {sheet?.kind === "new" && mods && (
        <mods.NewBooking
          initialDate={date}
          initialTime={sheet.time}
          today={today}
          maxDate={maxDate}
          defaultBarber={sheet.barber ?? filter ?? "any"}
          barbers={barbers}
          services={services}
          onClose={() => setSheet(null)}
          onSubmit={createBooking}
        />
      )}
      {sheet?.kind === "details" && mods && detail && (
        <mods.BookingDetails
          key={detail.id}
          booking={detail}
          group={detailGroup}
          barbers={barbers}
          nowMs={nowMs}
          handlers={handlers}
          onSelect={(b) => setSheet({ kind: "details", id: b.id })}
          onClose={() => setSheet(null)}
        />
      )}
    </main>
  );
}

export function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Φόρτωση" className="mt-3 space-y-px">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse bg-white/[0.05]" />
      ))}
    </div>
  );
}
