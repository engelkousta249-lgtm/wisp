"use client";
import type Lenis from "lenis";

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

const navOffset = () => -(parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 72) + 1;

/** Smooth-scroll to "#id" (Lenis when active, native otherwise). */
export function scrollToHash(hash: string, opts: { offset?: number; immediate?: boolean } = {}) {
  let el = document.querySelector<HTMLElement>(hash);
  if (!el) return false;
  // Phones/tablets: land on the booking panel itself, not the section intro,
  // so the calendar is on screen right away.
  if (hash === "#booking" && window.matchMedia("(max-width: 1023px)").matches) {
    el = document.getElementById("booking-panel") ?? el;
  }
  const offset = opts.offset ?? navOffset() - (el.id === "booking-panel" ? 12 : 0);
  if (window.__lenis) {
    window.__lenis.scrollTo(el, { offset, duration: 1.3, immediate: opts.immediate });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: opts.immediate ? "auto" : "smooth" });
  }
  history.replaceState(null, "", hash);
  return true;
}
