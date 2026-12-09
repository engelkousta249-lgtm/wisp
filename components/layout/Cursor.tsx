"use client";

import { useEffect, useRef, useState } from "react";

/** Desktop-only cursor: dot + trailing ring that grows over interactive elements. rAF lerp, no animation lib. */
export function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine) and (hover: hover)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    setEnabled(true);
    document.documentElement.classList.add("has-cursor");
    const p = { x: -100, y: -100 };
    const r = { x: -100, y: -100 };
    let raf = 0;
    let hover = false;
    let down = false;
    const tick = () => {
      r.x += (p.x - r.x) * 0.28;
      r.y += (p.y - r.y) * 0.28;
      if (dot.current) dot.current.style.transform = `translate3d(${p.x}px,${p.y}px,0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${r.x}px,${r.y}px,0) scale(${down ? 0.8 : hover ? 1.9 : 1})`;
      raf = Math.abs(p.x - r.x) + Math.abs(p.y - r.y) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      p.x = e.clientX;
      p.y = e.clientY;
      const h = Boolean((e.target as HTMLElement).closest("a,button,[role=button],[data-cursor=hover],label,input[type=checkbox]"));
      if (h !== hover) {
        hover = h;
        ring.current?.style.setProperty("opacity", h ? "1" : "0.6");
      }
      kick();
    };
    const d = () => ((down = true), kick());
    const u = () => ((down = false), kick());
    const leave = () => ((p.x = -100), (p.y = -100), kick());
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", d);
    window.addEventListener("pointerup", u);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", d);
      window.removeEventListener("pointerup", u);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  if (!enabled) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[70] mix-blend-difference">
      <div ref={dot} className="absolute -left-[3px] -top-[3px] h-1.5 w-1.5 rounded-full bg-white" />
      <div ref={ring} className="absolute -left-4 -top-4 h-8 w-8 rounded-full border border-white opacity-60 transition-[opacity,scale] duration-200" />
    </div>
  );
}
