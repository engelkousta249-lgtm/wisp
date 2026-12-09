import { SITE } from "@/lib/config";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { MagneticButton, Arrow } from "@/components/ui/MagneticButton";
import { HeroVisual } from "./HeroVisual";
import { RazorFallback } from "./RazorFallback";

/**
 * Full-viewport hero. Desktop: the headline sits BEHIND the floating 3D razor.
 * Mobile: a small static razor sits BELOW the headline (never covers it), and
 * tagline, rating and both CTAs fit in the first screen.
 * Text reveal is CSS-driven so the LCP element paints without waiting for JS.
 */
export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink">
      {/* Linear LED ceiling strips */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40">
        <div className="led absolute left-[8%] right-[52%] top-[88px] opacity-50" />
        <div className="led absolute left-[46%] right-[10%] top-[112px] opacity-35" />
        <div className="led absolute left-[24%] right-[30%] top-[136px] opacity-20" />
      </div>
      {/* Cool-white glow + vignette */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_48%,rgb(var(--glow-rgb)/0.13),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_40%,transparent_55%,rgb(0_0_0/0.8))]" />

      <div className="relative mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-5 pt-[calc(var(--nav-h)+1rem)] md:px-10 md:pt-[calc(var(--nav-h)+2.5rem)]">
        <p className="fade-up flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.34em] text-fog" style={{ ["--i" as string]: 0 }}>
          <span className="h-1.5 w-1.5 rounded-full bg-glow shadow-[0_0_10px_rgb(var(--glow-rgb))]" />
          Barber shop · Ηράκλειο
        </p>

        {/* Headline (z-0) + razor: overlay on desktop (z-10), below the text on mobile */}
        <div className="relative flex flex-1 flex-col items-center justify-center gap-2 py-5 md:py-10">
          <h1 id="hero-title" className="relative z-0 select-none text-center font-display uppercase leading-[0.8] tracking-[0.01em]">
            <span className="sr-only">WISP: κουρείο στο Ηράκλειο. </span>
            <span className="reveal-line text-[clamp(5.5rem,24vw,21rem)]" style={{ ["--i" as string]: 0 }}>
              <span>Crafted</span>
            </span>
            <span className="reveal-line text-[clamp(5.5rem,24vw,21rem)]" style={{ ["--i" as string]: 1 }}>
              <span className="text-outline">for men</span>
            </span>
          </h1>
          <RazorFallback idPrefix="rfm" className="fade-up w-[min(64vw,300px)] drop-shadow-[0_18px_30px_rgba(0,0,0,0.7)] md:hidden" />
          <div className="pointer-events-none absolute inset-0 z-10 hidden md:block">
            <HeroVisual />
          </div>
        </div>

        <div className="relative z-20 grid gap-5 pb-6 md:grid-cols-[1fr_auto] md:items-end md:gap-6 md:pb-12">
          <div className="fade-up space-y-3 md:space-y-5" style={{ ["--i" as string]: 1 }}>
            <p className="max-w-sm text-base leading-snug text-fg/90 md:text-xl">{SITE.motto}</p>
            <RatingBadge />
          </div>
          <div className="fade-up grid grid-cols-[1fr_auto] gap-2 sm:flex sm:gap-3" style={{ ["--i" as string]: 2 }}>
            <MagneticButton href="#booking" className="w-full !gap-2 !px-4 !tracking-[0.1em] whitespace-nowrap sm:w-auto sm:!gap-3 sm:!px-7 sm:!tracking-[0.16em]">
              Κλείσε ραντεβού <Arrow />
            </MagneticButton>
            <MagneticButton href="#services" variant="ghost" className="w-full !px-4 !tracking-[0.1em] whitespace-nowrap sm:w-auto sm:!px-7 sm:!tracking-[0.16em]">
              Δες τιμές
            </MagneticButton>
          </div>
        </div>
      </div>

      <a
        href="#booking"
        aria-label="Συνέχεια στις κρατήσεις"
        className="absolute bottom-6 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-3 text-[0.62rem] uppercase tracking-[0.4em] text-fog md:flex"
      >
        Scroll
        <span className="block h-10 w-px overflow-hidden bg-line">
          <span className="scroll-cue block h-full w-full bg-fg" />
        </span>
      </a>
    </section>
  );
}
