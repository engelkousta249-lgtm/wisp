"use client";

import { useEffect, useState } from "react";
import { useConsentAll } from "@/components/consent/ConsentBar";
import { CONTACT, mapsDirectionsUrl, mapsEmbedUrl } from "@/lib/config";
import { openStatus, todayWeekday, weeklyHours } from "@/lib/hours";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { InstagramIcon, TikTokIcon } from "@/components/ui/SocialIcons";

/**
 * Map is a click-to-load facade: no Google requests/cookies until the user
 * asks (GDPR + Lighthouse), and the page never waits for a heavy iframe.
 */
export function Location({ hours }: { hours?: Parameters<typeof weeklyHours>[0] }) {
  const [clicked, setMap] = useState(false);
  // "Αποδοχή" in the cookie bar loads the map by itself; otherwise click-to-load.
  const consentAll = useConsentAll();
  const map = clicked || consentAll;
  const [status, setStatus] = useState<{ open: boolean; text: string } | null>(null);
  const [today, setToday] = useState<number | null>(null);

  // Time-dependent UI only after mount → no hydration mismatch.
  useEffect(() => {
    const tick = () => {
      setStatus(openStatus(new Date(), hours));
      setToday(todayWeekday());
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <section id="location" aria-labelledby="location-title" className="relative border-t border-line bg-ink-2 py-14 md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading id="location-title" index="06" eyebrow="Πού θα μας βρεις" title={<>Έλα <span className="text-outline">από κει</span></>} />

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-5">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-fog">Διεύθυνση</p>
              <address className="mt-3 font-display text-5xl uppercase not-italic leading-[0.95]">
                {CONTACT.addressLine}
                <br />
                <span className="text-fog">
                  {CONTACT.postalCode} {CONTACT.city}
                </span>
              </address>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { href: `tel:${CONTACT.phoneLandline.tel}`, k: "Σταθερό", v: CONTACT.phoneLandline.display },
                { href: `tel:${CONTACT.phoneMobile.tel}`, k: "Κινητό", v: CONTACT.phoneMobile.display },
                { href: CONTACT.instagram.url, k: "Instagram", v: CONTACT.instagram.handle, icon: <InstagramIcon />, ext: true },
                { href: CONTACT.tiktok.url, k: "TikTok", v: CONTACT.tiktok.handle, icon: <TikTokIcon />, ext: true },
              ].map((c) => (
                <a
                  key={c.k}
                  href={c.href}
                  {...(c.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group flex items-center gap-4 border border-line p-4 transition-colors hover:border-fg hover:bg-white/[0.03]"
                >
                  {c.icon && <span className="grid h-10 w-10 shrink-0 place-items-center border border-line text-fg">{c.icon}</span>}
                  <span className="min-w-0">
                    <span className="block text-xs uppercase tracking-[0.22em] text-fog">{c.k}</span>
                    <span className="mt-1 block truncate font-medium">
                      {c.v} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">{c.ext ? "↗" : "→"}</span>
                    </span>
                  </span>
                </a>
              ))}
            </div>

            <div>
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs uppercase tracking-[0.28em] text-fog">Ωράριο</p>
                {status && (
                  <p className="flex items-center gap-2 text-sm">
                    <span className={`h-2 w-2 rounded-full ${status.open ? "bg-glow shadow-[0_0_10px_rgb(var(--glow-rgb))]" : "bg-fog/50"}`} aria-hidden />
                    {status.text}
                  </p>
                )}
              </div>
              <table className="w-full text-sm">
                <caption className="sr-only">Ωράριο λειτουργίας</caption>
                <tbody>
                  {weeklyHours(hours).map((h) => (
                    <tr key={h.day} className={`border-b border-line ${today === h.day ? "text-fg" : "text-fog"}`}>
                      <th scope="row" className="py-2.5 text-left font-normal">
                        {h.label}
                        {today === h.day && <span className="ml-2 text-xs uppercase tracking-widest text-glow">Σήμερα</span>}
                      </th>
                      <td className="py-2.5 text-right tabular-nums">{h.hours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <MagneticButton href={mapsDirectionsUrl}>
              Οδηγίες χάρτη <span aria-hidden>↗</span>
            </MagneticButton>
          </div>

          <div className="relative min-h-[380px] overflow-hidden border border-line bg-ink lg:col-span-7 lg:min-h-[560px]">
            {map ? (
              <iframe
                title="Χάρτης: WISP, Λεωφ. Δημοκρατίας 59, Ηράκλειο"
                src={mapsEmbedUrl}
                className="absolute inset-0 h-full w-full [filter:grayscale(1)_invert(0.92)_contrast(0.9)]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setMap(true)}
                className="group absolute inset-0 flex flex-col items-center justify-center gap-5 text-center"
                aria-label="Φόρτωση χάρτη Google"
              >
                {/* Abstract street-grid placeholder */}
                <svg aria-hidden className="absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="xMidYMid slice" viewBox="0 0 800 560">
                  <g stroke="rgb(255 255 255 / .14)" strokeWidth="1" fill="none">
                    {Array.from({ length: 14 }).map((_, i) => <path key={`h${i}`} d={`M0 ${i * 42 + 10} L800 ${i * 42 - 30}`} />)}
                    {Array.from({ length: 18 }).map((_, i) => <path key={`v${i}`} d={`M${i * 50} 0 L${i * 50 + 60} 560`} />)}
                  </g>
                  <path d="M-20 420 C 200 360, 420 300, 820 140" stroke="rgb(223 233 255 / .55)" strokeWidth="6" fill="none" />
                </svg>
                <span className="relative grid h-16 w-16 place-items-center rounded-full border border-glow/60 bg-ink shadow-[0_0_40px_rgb(var(--glow-rgb)/0.35)]">
                  <span className="h-3 w-3 rounded-full bg-glow" />
                  <span className="absolute inset-0 animate-ping rounded-full border border-glow/40" />
                </span>
                <span className="relative font-display text-3xl uppercase">WISP · Λεωφ. Δημοκρατίας 59</span>
                <span className="relative border border-line-strong bg-ink px-5 py-3 text-[0.75rem] font-semibold uppercase tracking-[0.18em] transition-colors group-hover:border-fg">
                  Φόρτωση χάρτη
                </span>
                <span className="relative max-w-xs px-6 text-xs text-fog">Ο χάρτης φορτώνεται από την Google όταν τον ανοίξεις.</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
