"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** Real photos of the shop in /public/images/gallery/ (w/h = actual file size). */
const PHOTOS = [
  { src: "/images/gallery/shop-01.webp", w: 1206, h: 1410, alt: "Ο χώρος του WISP με τον πέτρινο τοίχο, τους καθρέφτες και το γραμμικό φως" },
  { src: "/images/gallery/shop-06.webp", w: 1206, h: 1490, alt: "Barber την ώρα του fade, μέσα από τη βιτρίνα" },
  { src: "/images/gallery/shop-02.webp", w: 1206, h: 819, alt: "Η βιτρίνα του WISP · Crafted for men" },
  { src: "/images/gallery/shop-04.webp", w: 1206, h: 1301, alt: "Ράφια με προϊόντα styling δίπλα στον πέτρινο τοίχο" },
  { src: "/images/gallery/shop-09.webp", w: 1206, h: 1262, alt: "Στέγνωμα και φινίρισμα μετά το κούρεμα" },
  { src: "/images/gallery/shop-03.webp", w: 1206, h: 1459, alt: "Ο χώρος λουσίματος με τα ξύλινα ράφια και τις μαύρες πετσέτες" },
  { src: "/images/gallery/shop-10.webp", w: 1158, h: 1600, alt: "Τελικό αποτέλεσμα: low taper fade" },
  { src: "/images/gallery/shop-07.webp", w: 1206, h: 1423, alt: "Φωτισμένα ξύλινα ράφια με πετσέτες και φυτό" },
  { src: "/images/gallery/shop-08.webp", w: 1206, h: 1313, alt: "Καθαρό περίγραμμα με trimmer" },
  { src: "/images/gallery/shop-05.webp", w: 1206, h: 1416, alt: "Θέσεις κουρέματος με φωτισμένους καθρέφτες και η ρεσεψιόν" },
];
type Photo = (typeof PHOTOS)[number];

/** Mobile: horizontal snap carousel with a live counter. */
function Carousel({ onOpen }: { onOpen: (i: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const slide = el.firstElementChild as HTMLElement | null;
        if (!slide) return;
        const step = slide.offsetWidth + 12; // gap-3
        setCurrent(Math.min(PHOTOS.length - 1, Math.max(0, Math.round(el.scrollLeft / step))));
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const go = (d: number) => {
    const el = track.current;
    const slide = el?.firstElementChild as HTMLElement | null;
    if (el && slide) el.scrollBy({ left: d * (slide.offsetWidth + 12), behavior: "smooth" });
  };

  return (
    <div className="md:hidden">
      <div
        ref={track}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-5 scroll-px-5"
        aria-roledescription="carousel"
        aria-label="Φωτογραφίες του κουρείου"
      >
        {PHOTOS.map((p, i) => (
          <button
            key={p.src}
            type="button"
            onClick={() => onOpen(i)}
            aria-label={`Φωτογραφία ${i + 1} από ${PHOTOS.length}: ${p.alt}. Μεγέθυνση`}
            className="relative aspect-[4/5] w-[82%] shrink-0 snap-start overflow-hidden bg-ink-3"
          >
            <Image src={p.src} alt={p.alt} fill sizes="82vw" className="object-cover" />
            <span aria-hidden className="absolute inset-0 ring-1 ring-inset ring-white/10" />
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <p className="font-condensed text-lg font-extrabold tabular-nums" aria-live="polite">
          {current + 1} <span className="text-fog">/ {PHOTOS.length}</span>
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => go(-1)} disabled={current === 0} aria-label="Προηγούμενη" className="grid h-11 w-11 place-items-center border border-line-strong disabled:opacity-30">
            ←
          </button>
          <button type="button" onClick={() => go(1)} disabled={current === PHOTOS.length - 1} aria-label="Επόμενη" className="grid h-11 w-11 place-items-center border border-line-strong disabled:opacity-30">
            →
          </button>
        </div>
      </div>
    </div>
  );
}

/** Desktop: 3-column masonry with light parallax (rAF scroll listener, md+ only). */
function Masonry({ onOpen }: { onOpen: (i: number) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cols = [0, 1, 2].map((c) => PHOTOS.filter((_, i) => i % 3 === c));
  const ranges = [
    [40, -60],
    [120, -120],
    [10, -30],
  ];

  useEffect(() => {
    const el = wrap.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mq = window.matchMedia("(min-width: 768px)");
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!mq.matches) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const t = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      el.querySelectorAll<HTMLElement>("[data-col]").forEach((c, i) => {
        const [a, b] = ranges[i];
        c.style.transform = `translate3d(0,${a + (b - a) * t}px,0)`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
    // ranges is a constant
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={wrap} className="hidden grid-cols-3 gap-5 md:grid">
      {cols.map((items, c) => (
        <div key={c} data-col className="flex flex-col gap-5 will-change-transform">
          {items.map((p: Photo) => (
            <button
              key={p.src}
              type="button"
              onClick={() => onOpen(PHOTOS.indexOf(p))}
              aria-label={`Μεγέθυνση: ${p.alt}`}
              data-cursor="hover"
              className="group relative block overflow-hidden bg-ink-3"
              style={{ aspectRatio: `${p.w} / ${p.h}` }}
            >
              <Image
                src={p.src}
                alt={p.alt}
                fill
                sizes="(max-width: 1440px) 33vw, 460px"
                className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-expo)] group-hover:scale-105"
              />
              <span aria-hidden className="absolute inset-0 ring-1 ring-inset ring-white/10 transition group-hover:ring-white/30" />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Gallery() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="shop" aria-labelledby="shop-title" className="relative overflow-hidden border-t border-line bg-ink py-14 md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading
          id="shop-title"
          index="03"
          eyebrow="Ο χώρος"
          title={<>Το <span className="text-outline">κουρείο</span></>}
          intro="Λευκοί τοίχοι, πέτρα, μαύρες καρέκλες και γραμμικό φως. Ένας χώρος φτιαγμένος για να χαλαρώνεις όσο σε φτιάχνουμε."
        />
        <Carousel onOpen={setOpen} />
        <Masonry onOpen={setOpen} />
      </div>
      {open !== null && <Lightbox index={open} onClose={() => setOpen(null)} onIndex={setOpen} />}
    </section>
  );
}

function Lightbox({ index, onClose, onIndex }: { index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const n = PHOTOS.length;
  const prev = useCallback(() => onIndex((index - 1 + n) % n), [index, n, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % n), [index, n, onIndex]);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    window.__lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.__lenis?.start();
      document.body.style.overflow = prevOverflow;
      last?.focus();
    };
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose, prev, next]);

  const p = PHOTOS[index];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Φωτογραφία χώρου"
      className="fade-in fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm md:p-12"
      onClick={onClose}
    >
      <div
        key={p.src}
        className="zoom-in relative h-full max-h-[85vh] w-full max-w-5xl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (dx < -50) next();
          if (dx > 50) prev();
        }}
      >
        <Image src={p.src} alt={p.alt} fill sizes="100vw" className="object-contain" />
      </div>
      <p className="absolute bottom-5 left-1/2 w-[90%] -translate-x-1/2 text-center text-sm text-fog">
        {index + 1} / {n} · {p.alt}
      </p>
      <button ref={closeRef} type="button" onClick={onClose} aria-label="Κλείσιμο" className="absolute right-4 top-4 grid h-12 w-12 place-items-center border border-line-strong text-xl hover:border-fg">
        ✕
      </button>
      <button type="button" onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Προηγούμενη" className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center border border-line-strong hover:border-fg md:grid">
        ←
      </button>
      <button type="button" onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Επόμενη" className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center border border-line-strong hover:border-fg md:grid">
        →
      </button>
    </div>
  );
}
