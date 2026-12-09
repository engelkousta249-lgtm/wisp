"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONTACT, NAV_LINKS } from "@/lib/config";
import { Wordmark } from "@/components/ui/Wordmark";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { FacebookIcon, InstagramIcon, TikTokIcon } from "@/components/ui/SocialIcons";

/** Transparent over the hero → blurred glass after scrolling. Full-screen menu on mobile. */
export function Navbar({ home = true }: { home?: boolean }) {
  const [scrolled, setScrolled] = useState(!home);
  const [open, setOpen] = useState(false);
  const prefix = home ? "" : "/";

  useEffect(() => {
    if (!home) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [home]);

  useEffect(() => {
    const lenis = window.__lenis;
    if (open) {
      lenis?.stop();
      document.body.style.overflow = "hidden";
    } else {
      lenis?.start();
      document.body.style.overflow = "";
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 h-[var(--nav-h)] transition-[background,border-color,backdrop-filter] duration-500 ${
          scrolled || open
            ? "border-b border-line bg-ink/70 backdrop-blur-xl backdrop-saturate-150"
            : "border-b border-transparent"
        }`}
      >
        <nav aria-label="Κύρια πλοήγηση" className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 md:px-10">
          <Link href="/" aria-label="WISP, αρχική" className="relative z-10 text-[1.9rem]" onClick={() => setOpen(false)}>
            <Wordmark />
          </Link>

          <ul className="hidden items-center gap-9 lg:flex">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={`${prefix}${l.href}`}
                  className="group relative text-[0.78rem] font-medium uppercase tracking-[0.2em] text-fog transition-colors hover:text-fg"
                >
                  {l.label}
                  <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-fg transition-transform duration-500 ease-[var(--ease-expo)] group-hover:scale-x-100" />
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <MagneticButton href={`${prefix}#booking`} className="!min-h-10 !px-5 !py-2.5 !text-[0.72rem]">
                Κλείσε ραντεβού
              </MagneticButton>
            </div>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Κλείσιμο μενού" : "Άνοιγμα μενού"}
              className="relative z-10 grid h-11 w-11 place-items-center lg:hidden"
            >
              <span className="relative block h-3 w-7">
                <span className={`absolute left-0 top-0 h-px w-full bg-fg transition-transform duration-500 ease-[var(--ease-expo)] ${open ? "translate-y-1.5 rotate-45" : ""}`} />
                <span className={`absolute bottom-0 left-0 h-px w-full bg-fg transition-transform duration-500 ease-[var(--ease-expo)] ${open ? "-translate-y-1.5 -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Always mounted; clip-path + visibility transitions (CSS only, no animation lib). */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Μενού"
        aria-hidden={!open}
        inert={!open}
        style={{ clipPath: open ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)" }}
        className={`fixed inset-0 z-40 flex flex-col bg-ink px-6 pb-10 pt-[calc(var(--nav-h)+2rem)] transition-[clip-path,visibility] duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] lg:hidden ${
          open ? "visible" : "invisible"
        }`}
      >
        <div className="led absolute inset-x-6 top-[var(--nav-h)] opacity-60" aria-hidden />
        <ul className="flex flex-1 flex-col justify-center gap-1">
          {NAV_LINKS.map((l, i) => (
            <li key={l.href} className="overflow-hidden">
              <a
                href={`${prefix}${l.href}`}
                onClick={() => setOpen(false)}
                style={{ transitionDelay: open ? `${250 + i * 60}ms` : "0ms" }}
                className={`flex items-baseline gap-4 py-1 font-display text-[clamp(3rem,15vw,5rem)] uppercase leading-[0.95] transition-transform duration-700 ease-[var(--ease-expo)] ${
                  open ? "translate-y-0" : "translate-y-[110%]"
                }`}
              >
                <span className="font-sans text-xs tracking-widest text-fog">0{i + 1}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div
          style={{ transitionDelay: open ? "500ms" : "0ms" }}
          className={`grid gap-3 border-t border-line pt-6 text-sm text-fog transition-[opacity,transform] duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
        >
          <a href={`tel:${CONTACT.phoneLandline.tel}`} className="text-fg">{CONTACT.phoneLandline.display}</a>
          <div className="flex gap-3">
            {[
              { href: CONTACT.instagram.url, label: "Instagram", icon: <InstagramIcon /> },
              { href: CONTACT.tiktok.url, label: "TikTok", icon: <TikTokIcon /> },
              { href: CONTACT.facebook.url, label: "Facebook", icon: <FacebookIcon /> },
            ].map((x) => (
              <a key={x.href} href={x.href} target="_blank" rel="noopener noreferrer" aria-label={x.label} className="grid h-11 w-11 place-items-center border border-line text-fg">
                {x.icon}
              </a>
            ))}
          </div>
          <a href={`${prefix}#booking`} onClick={() => setOpen(false)} className="mt-3 bg-fg py-4 text-center text-[0.8rem] font-semibold uppercase tracking-[0.18em] text-ink">
            Κλείσε ραντεβού
          </a>
        </div>
      </div>
    </>
  );
}
