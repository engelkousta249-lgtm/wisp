import Link from "next/link";
import { ConsentSettingsLink } from "@/components/consent/ConsentBar";
import { CONTACT, SITE } from "@/lib/config";
import { groupedHours } from "@/lib/hours";
import { Wordmark } from "@/components/ui/Wordmark";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/ui/SocialIcons";

export function Footer({ prefix = "", hours }: { prefix?: string; hours?: Parameters<typeof groupedHours>[0] }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden border-t border-line bg-ink pb-28 pt-14 md:pb-10 md:pt-20">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Wordmark withTag className="text-[3.2rem]" />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-fog">{SITE.motto}</p>
            <a
              href={`${prefix}#booking`}
              className="mt-8 inline-flex items-center gap-3 border-b border-fg pb-1 text-sm font-semibold uppercase tracking-[0.18em]"
            >
              Κλείσε ραντεβού →
            </a>
          </div>

          <div className="grid gap-10 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="mb-4 text-xs uppercase tracking-[0.28em] text-fog">Επικοινωνία</h3>
              <address className="space-y-2 text-sm not-italic leading-relaxed">
                <p>
                  {CONTACT.addressLine}
                  <br />
                  {CONTACT.postalCode} {CONTACT.city}
                </p>
                <p><a className="hover:text-glow" href={`tel:${CONTACT.phoneLandline.tel}`}>{CONTACT.phoneLandline.display}</a></p>
                <p><a className="hover:text-glow" href={`tel:${CONTACT.phoneMobile.tel}`}>{CONTACT.phoneMobile.display}</a></p>
              </address>
            </div>
            <div>
              <h3 className="mb-4 text-xs uppercase tracking-[0.28em] text-fog">Ωράριο</h3>
              <ul className="space-y-2 text-sm">
                {groupedHours(hours).map((g) => (
                  <li key={g.days} className="flex flex-col">
                    <span className="text-fog">{g.days}</span>
                    <span className={g.closed ? "text-fog" : ""}>{g.hours}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-4 text-xs uppercase tracking-[0.28em] text-fog">Social</h3>
              <ul className="space-y-2 text-sm">
                {[
                  { href: CONTACT.instagram.url, label: `Instagram ${CONTACT.instagram.handle}`, icon: <InstagramIcon className="h-4 w-4" /> },
                  { href: CONTACT.tiktok.url, label: `TikTok ${CONTACT.tiktok.handle}`, icon: <TikTokIcon className="h-4 w-4" /> },
                  { href: CONTACT.facebook.url, label: `Facebook ${CONTACT.facebook.handle}`, icon: <FacebookIcon className="h-4 w-4" /> },
                ].map((s) => (
                  <li key={s.href}>
                    <a className="inline-flex items-center gap-2.5 hover:text-glow" href={s.href} target="_blank" rel="noopener noreferrer">
                      {s.icon}
                      {s.label}
                    </a>
                  </li>
                ))}
                <li><a className="hover:text-glow" href={CONTACT.googleReviewsUrl} target="_blank" rel="noopener noreferrer">Google κριτικές</a></li>
              </ul>
            </div>
          </div>
        </div>

        {/* Decorative watermark as SVG text (not readable copy, so no contrast rule applies) */}
        <svg aria-hidden="true" viewBox="0 0 400 118" className="pointer-events-none mt-12 w-full select-none md:mt-20">
          <text x="0" y="112" textLength="400" lengthAdjust="spacingAndGlyphs" className="font-display" fontSize="150" fill="rgb(255 255 255 / 0.04)">
            WISP
          </text>
        </svg>

        <div className="mt-6 flex flex-col gap-4 border-t border-line pt-6 text-xs text-fog md:flex-row md:items-center md:justify-between">
          <p>© {year} WISP · crafted for men · Ηράκλειο Κρήτης</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li><Link className="hover:text-fg" href="/oroi-xrisis">Όροι χρήσης</Link></li>
            <li><Link className="hover:text-fg" href="/politiki-aporritou">Πολιτική απορρήτου</Link></li>
            <li><Link className="hover:text-fg" href="/politiki-cookies">Πολιτική cookies</Link></li>
            <li><ConsentSettingsLink className="hover:text-fg" /></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
