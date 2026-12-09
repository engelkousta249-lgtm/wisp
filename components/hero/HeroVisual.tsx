"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { RazorFallback } from "./RazorFallback";

const RazorCanvas = dynamic(() => import("./RazorCanvas"), { ssr: false });

/** Cheap capability checks before downloading three.js at all. */
function canUse3D(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  // Phones get the static razor (rendered by Hero); 3D is desktop/tablet only.
  if (!window.matchMedia("(min-width: 768px)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if ((nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 2) return false;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    // Software rasterizers (no GPU) can't run the scene smoothly.
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Loads the 3D razor lazily after the page is idle (later on phones, to keep
 * the main thread free for LCP/TBT), pauses rendering when off-screen or the
 * tab is hidden, and falls back to the SVG on weak devices or low FPS.
 */
export function HeroVisual() {
  const wrap = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const [active, setActive] = useState(true);

  // three.js (~250 KB) + shader compilation is heavy, so it starts only after
  // the visitor's first interaction, then waits for an idle moment. Until then
  // the SVG razor is shown, so first paint and first input are never blocked.
  // The capability probe creates a WebGL context (itself costly), so it runs
  // inside the idle callback too, never during page load.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const events = ["pointermove", "pointerdown", "touchstart", "scroll", "keydown", "wheel"] as const;
    let idle = 0;
    const start = () => {
      events.forEach((e) => window.removeEventListener(e, start));
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 50));
      idle = ric(() => canUse3D() && setLoad(true), { timeout: 1200 }) as number;
    };
    events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      events.forEach((e) => window.removeEventListener(e, start));
      window.cancelIdleCallback?.(idle);
    };
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let onScreen = true;
    const update = () => setActive(onScreen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const show3D = load && !slow;
  return (
    <div ref={wrap} className="absolute inset-0">
      <div
        className={`absolute inset-0 grid place-items-center transition-opacity duration-1000 ${ready && !slow ? "opacity-0" : "opacity-100"}`}
      >
        <RazorFallback className="w-[min(88vw,980px)] -translate-y-[4%] drop-shadow-[0_30px_60px_rgba(0,0,0,0.7)] md:w-[min(64vw,980px)]" />
      </div>
      {show3D && (
        <div className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
          <RazorCanvas active={active} onReady={() => setReady(true)} onSlow={() => setSlow(true)} />
        </div>
      )}
    </div>
  );
}
