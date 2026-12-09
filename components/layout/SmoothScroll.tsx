"use client";

import type Lenis from "lenis";
import { useEffect } from "react";
import { scrollToHash } from "@/lib/scroll";

/**
 * Lenis smooth scrolling (off for reduced-motion users) + in-page anchor
 * handling with navbar offset for every <a href="#…"> / "/#…".
 */
export function SmoothScroll() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Touch devices scroll natively (Lenis only smooths wheel input): skip the library entirely.
    const wheel = window.matchMedia("(pointer: fine) and (hover: hover)").matches;
    let lenis: Lenis | undefined;
    let raf = 0;
    let idle = 0;
    let dead = false;
    // Lenis measures the page (forced layout), so it starts once the browser
    // is idle, not during hydration. Native scrolling works until then.
    if (!reduce && wheel) {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idle = ric(
        () => {
          import("lenis").then(({ default: L }) => {
            if (dead) return;
            lenis = new L({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true });
            window.__lenis = lenis;
            const loop = (t: number) => {
              lenis!.raf(t);
              raf = requestAnimationFrame(loop);
            };
            raf = requestAnimationFrame(loop);
          });
        },
        { timeout: 1500 },
      ) as number;
    }

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest("a");
      const href = a?.getAttribute("href");
      if (!href) return;
      const hash = href.startsWith("#") ? href : href.startsWith("/#") && location.pathname === "/" ? href.slice(1) : null;
      if (!hash || hash === "#") return;
      if (scrollToHash(hash)) e.preventDefault();
    };
    document.addEventListener("click", onClick);

    // Deep link (/#booking) on first load
    if (location.hash) setTimeout(() => scrollToHash(location.hash, { immediate: true }), 50);

    return () => {
      dead = true;
      document.removeEventListener("click", onClick);
      window.cancelIdleCallback?.(idle);
      cancelAnimationFrame(raf);
      lenis?.destroy();
      delete window.__lenis;
    };
  }, []);
  return null;
}
