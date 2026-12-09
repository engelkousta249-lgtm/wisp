"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { DayAvailability } from "@/lib/types";
import type { BookingActionResult, PublicBooking } from "@/lib/booking-public";
import { BARBERS, barberById, type Barber } from "@/lib/barbers";
import { SERVICES, formatPrice, serviceById, type Service } from "@/lib/services";
import type { PlanItem } from "@/lib/availability";
import { formatDayShort, upperGreek } from "@/lib/time";
import { CONTACT } from "@/lib/config";
import { planText } from "@/lib/group";
import { submitBooking } from "@/app/actions/booking";
import { Calendar } from "./Calendar";
import { StepBarber } from "./StepBarber";
import { StepServices, groupTotal } from "./StepServices";
import { StepParty } from "./StepParty";
import { StepTime } from "./StepTime";
import { StepDetails, emptyDetails, validateDetails, type Details } from "./StepDetails";
import { Success } from "./Success";

export const STEPS = [
  { key: "party", label: "Άτομα", title: "Πόσα άτομα;" },
  { key: "date", label: "Ημερομηνία", title: "Πότε σε βολεύει;" },
  { key: "barber", label: "Κομμωτής", title: "Με ποιον;" },
  { key: "services", label: "Υπηρεσίες", title: "Τι θα κάνουμε;" },
  { key: "time", label: "Ώρα", title: "Διάλεξε ώρα" },
  { key: "details", label: "Στοιχεία", title: "Τα στοιχεία σου" },
] as const;

/** Event other sections dispatch to pre-select a service (e.g. price list). */
export const PRESELECT_EVENT = "wisp:preselect-service";

export function summaryLine(s: { party: number; date: string | null; barberId: string | null; serviceIds: string[]; time: string | null }) {
  const barber = s.barberId === "any" ? "Οποιοσδήποτε" : s.barberId ? barberById(s.barberId)?.name : null;
  const services = s.party > 1 ? "" : s.serviceIds.map((id) => serviceById(id)?.short).filter(Boolean).join(" + ");
  return [s.party > 1 && `${s.party} ΑΤΟΜΑ`, s.date && formatDayShort(s.date), barber && upperGreek(barber), services && upperGreek(services), s.time]
    .filter(Boolean)
    .join(" · ");
}

export function BookingWizard({ services = SERVICES, barbers = BARBERS }: { services?: Service[]; barbers?: Barber[] }) {
  const [step, setStep] = useState(0);
  const [party, setParty] = useState(1);
  /** Services per person; person 1 is the contact. */
  const [people, setPeople] = useState<string[][]>([[]]);
  const [same, setSame] = useState(true);
  const [names, setNames] = useState<string[]>([]);
  const [plan, setPlan] = useState<PlanItem[] | null>(null);
  const [dir, setDir] = useState(1);
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [daysError, setDaysError] = useState(false);
  const [date, setDate] = useState<string | null>(null);
  const [barberId, setBarberId] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>(emptyDetails);
  const [honeypot, setHoneypot] = useState("");
  const [result, setResult] = useState<PublicBooking | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string[] | undefined>>();
  const [slotRefresh, setSlotRefresh] = useState(0);
  const [pending, startTransition] = useTransition();
  const startedAt = useRef(Date.now());
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const interacted = useRef(false);

  const loadDays = useCallback(() => {
    setDaysError(false);
    setDays(null);
    fetch(`/api/days?party=${party}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { days: DayAvailability[] }) => setDays(d.days))
      .catch(() => setDaysError(true));
  }, [party]);
  useEffect(loadDays, [loadDays]);

  // Price list rows can push a service into the selection.
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      setPeople((cur) => cur.map((ids, i) => (i === 0 || same ? (ids.includes(id) ? ids : [...ids, id]) : ids)));
      setTime(null);
    };
    window.addEventListener(PRESELECT_EVENT, on);
    return () => window.removeEventListener(PRESELECT_EVENT, on);
  }, [same]);

  const go = (next: number) => {
    interacted.current = true;
    setDir(next > step ? 1 : -1);
    setStep(next);
    setFormError(null);
  };

  // After a step change: move focus to the new heading and make sure the
  // panel top is visible (phones), so keyboard & screen-reader users follow.
  useEffect(() => {
    if (!interacted.current) return;
    headingRef.current?.focus({ preventScroll: true });
    const top = panelRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight * 0.6) {
      const y = window.scrollY + top - 90;
      if (window.__lenis) window.__lenis.scrollTo(y, { duration: 0.8 });
      else window.scrollTo({ top: y, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [step, result]);

  const availableBarbers = days?.find((d) => d.date === date)?.barbers ?? [];
  const serviceIds = people[0] ?? [];

  const pickParty = (n: number) => {
    if (n !== party) {
      setParty(n);
      setPeople((cur) => Array.from({ length: n }, (_, i) => cur[i] ?? (same ? cur[0] ?? [] : [])));
      setNames((cur) => cur.slice(0, n - 1));
      setDate(null);
      setTime(null);
    }
    go(1);
  };
  const pickDate = (d: string) => {
    setDate(d);
    setTime(null);
    const avail = days?.find((x) => x.date === d)?.barbers ?? [];
    if (barberId && barberId !== "any" && !avail.includes(barberId)) setBarberId(null);
    go(2);
  };
  const pickBarber = (id: string) => {
    setBarberId(id);
    setTime(null);
    go(3);
  };
  const pickTime = (t: string, plan: PlanItem[]) => {
    setTime(t);
    setPlan(plan);
    go(5);
  };

  const canNext = [true, Boolean(date), Boolean(barberId), people.every((p) => p.length > 0), Boolean(time), true][step];
  const total = groupTotal(people, services);

  const submit = () => {
    const errs = validateDetails(details);
    if (Object.keys(errs).length) {
      setServerErrors(Object.fromEntries(Object.entries(errs).map(([k, v]) => [k, [v]])));
      setFormError("Συμπλήρωσε σωστά τα υποχρεωτικά πεδία.");
      return;
    }
    setFormError(null);
    startTransition(async () => {
      let res: BookingActionResult;
      try {
        res = await submitBooking({
          ...details,
          date,
          time,
          barberId,
          people: people.map((ids, i) => ({ serviceIds: ids, name: i ? names[i - 1]?.trim() || undefined : undefined })),
          website: honeypot,
          startedAt: startedAt.current,
        });
      } catch {
        res = { ok: false, code: "server", error: `Πρόβλημα σύνδεσης. Δοκίμασε ξανά ή πάρε μας στο ${CONTACT.phoneLandline.display}.` };
      }
      if (res.ok) {
        interacted.current = true;
        setResult(res.booking);
        loadDays();
        return;
      }
      if (res.code === "unavailable") {
        setTime(null);
        setSlotRefresh((n) => n + 1);
        loadDays();
        go(4); // go() clears formError, so the message is set after it
      }
      setFormError(res.error);
      setServerErrors(res.fieldErrors);
    });
  };

  const reset = () => {
    setResult(null);
    setDate(null);
    setBarberId(null);
    setParty(1);
    setPeople([[]]);
    setSame(true);
    setNames([]);
    setTime(null);
    setDetails((d) => ({ ...emptyDetails, phone: d.phone, firstName: d.firstName, lastName: d.lastName, email: d.email }));
    startedAt.current = Date.now();
    go(0);
  };

  const summary = summaryLine({ party, date, barberId, serviceIds, time });

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
      {/* Step list (desktop): doubles as navigation back to completed steps */}
      <ol className="hidden self-start lg:sticky lg:top-28 lg:col-span-4 lg:block" aria-label="Βήματα κράτησης">
        {STEPS.map((s, i) => {
          const value = [
            `${party} ${party === 1 ? "άτομο" : "άτομα"}`,
            date && formatDayShort(date),
            barberId && (barberId === "any" ? "Οποιοσδήποτε" : barberById(barberId)?.name),
            people.every((p) => p.length) ? formatPrice(total) : null,
            time,
            null,
          ][i];
          const reachable = !result && i < step;
          return (
            <li key={s.key} className="border-b border-line first:border-t">
              <button
                type="button"
                disabled={!reachable}
                onClick={() => go(i)}
                aria-current={i === step && !result ? "step" : undefined}
                className="flex w-full items-center gap-5 py-4 text-left disabled:cursor-default"
              >
                <span className={`font-condensed text-sm tabular-nums ${i === step && !result ? "text-glow" : "text-fog"}`}>0{i + 1}</span>
                <span className={`font-condensed text-2xl font-extrabold uppercase ${i === step && !result ? "text-fg" : i < step || result ? "text-fg/80" : "text-fog/60"}`}>
                  {s.label}
                </span>
                <span className="ml-auto text-sm text-fog">{value}</span>
              </button>
            </li>
          );
        })}
        <li className="pt-6 text-sm text-fog">
          Προτιμάς τηλέφωνο;{" "}
          <a href={`tel:${CONTACT.phoneLandline.tel}`} className="text-fg underline underline-offset-4">
            {CONTACT.phoneLandline.display}
          </a>
        </li>
      </ol>

      <div ref={panelRef} id="booking-panel" className="relative min-w-0 border border-line bg-ink-2/80 lg:col-span-8">
        <div aria-hidden className="led absolute inset-x-10 -top-px opacity-70" />
        {!result && (
          <div className="border-b border-line px-4 py-4 sm:px-8 sm:py-5">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-fog" aria-live="polite">
                Βήμα {step + 1} από {STEPS.length} · <span className="text-fg">{STEPS[step].label}</span>
              </p>
            </div>
            <div className="mt-4 grid grid-cols-6 gap-1.5" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s.key} className="h-[2px] overflow-hidden bg-line">
                  <span
                    className={`block h-full origin-left bg-fg shadow-[0_0_8px_rgb(var(--glow-rgb))] transition-transform duration-500 ease-[var(--ease-expo)] ${i <= step ? "scale-x-100" : "scale-x-0"}`}
                  />
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="relative min-h-[300px] overflow-hidden px-4 py-6 sm:min-h-[420px] sm:px-8 sm:py-9">
          {/* Keyed remount + CSS enter animation (direction-aware); no exit animation needed. */}
          <div key={result ? "done" : step} className={interacted.current ? (dir > 0 ? "step-in-fwd" : "step-in-back") : undefined}>
              {result ? (
                <Success booking={result} onReset={reset} />
              ) : (
                <>
                  <h3 ref={headingRef} tabIndex={-1} className="mb-5 font-display text-[2.1rem] uppercase leading-none outline-none sm:mb-7 sm:text-5xl">
                    {STEPS[step].title}
                  </h3>
                  {step === 0 && <StepParty value={party} onChange={pickParty} />}
                  {step === 1 &&
                    (days ? (
                      <Calendar days={days} value={date} onChange={pickDate} />
                    ) : daysError ? (
                      <div role="alert" className="border border-line p-6 text-center text-fog">
                        <p>
                          Δεν φόρτωσε το ημερολόγιο.{" "}
                          <button type="button" onClick={loadDays} className="text-fg underline underline-offset-4">
                            Δοκίμασε ξανά
                          </button>
                        </p>
                        <p className="mt-3 text-sm">
                          Ή κλείσε τηλεφωνικά στο{" "}
                          <a href={`tel:${CONTACT.phoneLandline.tel}`} className="whitespace-nowrap text-fg underline underline-offset-4">
                            {CONTACT.phoneLandline.display}
                          </a>
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-7 gap-2" aria-busy="true" aria-label="Φόρτωση ημερολογίου">
                        {Array.from({ length: 28 }).map((_, i) => (
                          <div key={i} className="aspect-square animate-pulse bg-white/[0.04]" />
                        ))}
                      </div>
                    ))}
                  {step === 2 && <StepBarber barbers={barbers} available={availableBarbers} value={barberId} onChange={pickBarber} party={party} />}
                  {step === 3 && <StepServices services={services} value={people} onChange={setPeople} same={same} onSame={setSame} />}
                  {step === 4 && date && barberId && (
                    <StepTime
                      date={date}
                      barberId={barberId}
                      party={party}
                      value={time}
                      onChange={pickTime}
                      onChangeDay={() => go(1)}
                      onChangeBarber={() => {
                        setBarberId("any");
                        setSlotRefresh((n) => n + 1);
                      }}
                      refreshKey={slotRefresh}
                    />
                  )}
                  {step === 5 && party > 1 && plan && (
                    <p className="mb-5 border border-glow/40 bg-glow/[0.06] px-4 py-3 text-[0.95rem]">
                      <span className="mr-2 text-xs font-semibold uppercase tracking-[0.2em] text-fog">Πλάνο</span>
                      {planText(plan, (id) => barberById(id)?.name ?? id)}
                    </p>
                  )}
                  {step === 5 && (
                    <StepDetails
                      party={party}
                      names={names}
                      onNames={setNames}
                      value={details}
                      onChange={(d) => {
                        setDetails(d);
                        setServerErrors(undefined);
                      }}
                      honeypot={honeypot}
                      onHoneypot={setHoneypot}
                      serverErrors={serverErrors}
                    />
                  )}
                  {formError && (
                    <p role="alert" className="mt-6 border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
                      {formError}
                    </p>
                  )}
                </>
              )}
          </div>
        </div>

        {!result && (
          <div style={{ bottom: "var(--consent-h, 0px)" }} className="sticky bottom-0 z-10 border-t border-line bg-ink-2/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-8 sm:py-4">
            <p className={`mb-2 min-w-0 truncate font-condensed text-sm font-extrabold uppercase tracking-[0.08em] text-fg/90 sm:mb-3 sm:min-h-5 sm:text-base ${summary ? "" : "hidden sm:block"}`} aria-live="polite">
              {summary || <span className="text-fog">Διάλεξε ημερομηνία για να ξεκινήσεις</span>}
            </p>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => go(step - 1)}
                disabled={step === 0 || pending}
                className="inline-flex min-h-12 items-center gap-2 px-1 text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-fog transition-colors hover:text-fg disabled:invisible"
              >
                <span aria-hidden>←</span> Πίσω
              </button>
              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => go(step + 1)}
                  disabled={!canNext}
                  className="inline-flex min-h-12 items-center gap-3 bg-fg px-6 text-[0.78rem] font-semibold uppercase tracking-[0.16em] text-ink transition-all hover:bg-white disabled:bg-white/10 disabled:text-fog"
                >
                  Συνέχεια <span aria-hidden>→</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submit}
                  disabled={pending}
                  className="inline-flex min-h-12 items-center gap-3 bg-fg px-5 text-[0.74rem] font-semibold uppercase tracking-[0.12em] text-ink transition-all sm:px-6 sm:text-[0.78rem] sm:tracking-[0.16em] hover:bg-white hover:shadow-[0_0_40px_-6px_rgb(var(--glow-rgb)/0.7)] disabled:opacity-60"
                >
                  {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink border-t-transparent" aria-hidden />}
                  {pending ? "Κράτηση…" : "Επιβεβαίωση κράτησης"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
