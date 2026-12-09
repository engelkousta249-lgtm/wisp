"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CONSENT_EVENT, CONSENT_OPEN_EVENT, readConsent, saveConsent, type Consent } from "@/lib/consent";

/**
 * Bottom consent bar (Greek). Two equal buttons, small "Ρυθμίσεις" link.
 * While it is open, its height is published as --consent-h so the sticky
 * booking footer and the mobile CTA sit above it instead of under it.
 */
export function ConsentBar() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [maps, setMaps] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!readConsent()) setOpen(true);
    const reopen = () => {
      setMaps(readConsent() === "all");
      setSettings(true);
      setOpen(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!open || !ref.current) {
      root.style.removeProperty("--consent-h");
      return;
    }
    const el = ref.current;
    const ro = new ResizeObserver(() => root.style.setProperty("--consent-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--consent-h");
    };
  }, [open, settings]);

  const choose = (v: Consent) => {
    saveConsent(v);
    setOpen(false);
    setSettings(false);
  };

  if (!open) return null;

  const btn =
    "min-h-12 flex-1 basis-0 border px-3 text-[0.8rem] font-semibold uppercase tracking-[0.12em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Cookies"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-line-strong bg-ink-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgb(0_0_0/0.5)] md:px-8"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 md:flex-row md:items-center md:gap-8">
        <div className="min-w-0 flex-1 text-sm leading-snug text-fg/85">
          <p>
            Χρησιμοποιούμε μόνο τα απαραίτητα cookies. Με «Αποδοχή» φορτώνει και ο χάρτης Google.{" "}
            <Link href="/politiki-cookies" className="whitespace-nowrap underline underline-offset-4">
              Πολιτική cookies
            </Link>
          </p>
          {settings && (
            <div className="mt-3 grid gap-2 border-t border-line pt-3">
              <label className="flex min-h-11 items-center justify-between gap-4">
                <span>
                  <span className="block font-medium text-fg">Απαραίτητα</span>
                  <span className="text-xs text-fog">Η επιλογή σου και η σύνδεση του καταστήματος. Πάντα ενεργά.</span>
                </span>
                <input type="checkbox" checked disabled className="h-5 w-5 accent-[#dfe9ff]" />
              </label>
              <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
                <span>
                  <span className="block font-medium text-fg">Χάρτης Google</span>
                  <span className="text-xs text-fog">Φορτώνει αυτόματα τον χάρτη. Η Google μπορεί να βάλει δικά της cookies.</span>
                </span>
                <input type="checkbox" checked={maps} onChange={(e) => setMaps(e.target.checked)} className="h-5 w-5 cursor-pointer accent-[#dfe9ff]" />
              </label>
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-2 md:w-[420px]">
          {settings ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => choose(maps ? "all" : "necessary")} className={`${btn} border-fg bg-fg text-ink`}>
                Αποθήκευση
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <button type="button" onClick={() => choose("all")} className={`${btn} border-fg bg-fg text-ink hover:bg-white`}>
                  Αποδοχή
                </button>
                <button type="button" onClick={() => choose("necessary")} className={`${btn} border-fg bg-fg text-ink hover:bg-white`}>
                  Μόνο απαραίτητα
                </button>
              </div>
              <button type="button" onClick={() => setSettings(true)} className="self-center px-2 py-1 text-xs text-fog underline underline-offset-4 hover:text-fg md:self-end">
                Ρυθμίσεις
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Re-open the bar from anywhere (footer link). */
export function ConsentSettingsLink({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>
      Ρυθμίσεις cookies
    </button>
  );
}

/** true once the visitor accepted everything (live). */
export function useConsentAll() {
  const [all, setAll] = useState(false);
  useEffect(() => {
    setAll(readConsent() === "all");
    const on = (e: Event) => setAll((e as CustomEvent<Consent>).detail === "all");
    window.addEventListener(CONSENT_EVENT, on);
    return () => window.removeEventListener(CONSENT_EVENT, on);
  }, []);
  return all;
}
