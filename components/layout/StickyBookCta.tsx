"use client";

import { useEffect, useState } from "react";

/**
 * Mobile-only bottom CTA. Visible after the hero, hidden while the booking
 * section is on screen (no point pointing at what you're looking at).
 */
export function StickyBookCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const booking = document.getElementById("booking");
    const hero = document.getElementById("top");
    let heroVisible = true;
    let bookingVisible = false;
    const update = () => setShow(!heroVisible && !bookingVisible);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.target === hero) heroVisible = e.intersectionRatio > 0.25;
          if (e.target === booking) bookingVisible = e.isIntersecting;
        }
        update();
      },
      { threshold: [0, 0.25] },
    );
    if (hero) io.observe(hero);
    if (booking) io.observe(booking);
    return () => io.disconnect();
  }, []);

  return (
    <div
      aria-hidden={!show}
      inert={!show}
      style={{ bottom: "var(--consent-h, 0px)" }}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/80 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl transition-transform duration-500 ease-[var(--ease-expo)] md:hidden ${
        show ? "translate-y-0" : "translate-y-[120%]"
      }`}
    >
      <a
        href="#booking"
        className="flex h-13 items-center justify-center gap-3 bg-fg text-[0.82rem] font-semibold uppercase tracking-[0.18em] text-ink"
      >
        Κλείσε ραντεβού
        <span aria-hidden>→</span>
      </a>
    </div>
  );
}
