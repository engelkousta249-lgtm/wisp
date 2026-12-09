"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Fades/slides children in once when scrolled into view.
 * One shared IntersectionObserver + CSS transitions (see [data-reveal] in
 * globals.css): far cheaper to hydrate than an animation-library wrapper per
 * element. Content stays visible without JS (CSS gate: `scripting: enabled`).
 */
let io: IntersectionObserver | null = null;
function observer() {
  return (io ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        // Blocks much taller than the viewport may never reach 15%: reveal those on first contact.
        if (e.isIntersecting && (e.intersectionRatio >= 0.15 || e.boundingClientRect.height > window.innerHeight * 4)) {
          e.target.classList.add("is-in");
          io!.unobserve(e.target);
        }
      }
    },
    // Reveal once ~15% of the element is on screen (the old -10% margin fired too late).
    { rootMargin: "0px 0px -5% 0px", threshold: [0, 0.15] },
  ));
}

type Props = {
  as?: "div" | "li" | "article";
  delay?: number;
  className?: string;
  children: ReactNode;
};

export function Reveal({ as: Tag = "div", delay = 0, className, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    observer().observe(el);
    return () => observer().unobserve(el);
  }, []);
  return (
    <Tag
      ref={ref as never}
      data-reveal=""
      className={className}
      style={delay ? ({ "--reveal-delay": `${delay}s` } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
