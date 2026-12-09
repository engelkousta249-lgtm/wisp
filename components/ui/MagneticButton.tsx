"use client";

import Link from "next/link";
import { useRef, type ReactNode, type MouseEvent } from "react";

type Props = {
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  variant?: "solid" | "ghost" | "dark";
  className?: string;
  /** Pull strength in px. */
  strength?: number;
  ariaLabel?: string;
  type?: "button" | "submit";
  disabled?: boolean;
};

const styles = {
  solid: "bg-fg text-ink hover:bg-white shadow-[0_0_0_0_rgb(var(--glow-rgb)/0)] hover:shadow-[0_0_40px_-6px_rgb(var(--glow-rgb)/0.6)]",
  ghost: "border border-line-strong text-fg hover:border-fg hover:bg-white/5",
  dark: "bg-ink text-fg hover:bg-ink-3",
};

/** CTA that drifts toward the pointer (desktop). Static on touch / reduced motion. */
export function MagneticButton({
  href,
  onClick,
  children,
  variant = "solid",
  className = "",
  strength = 14,
  ariaLabel,
  type = "button",
  disabled,
}: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);

  // Pointer-follow via a CSS transition on transform: no animation library on the hero's critical path.
  const move = (e: MouseEvent) => {
    if (!ref.current || !innerRef.current || window.matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches) return;
    const r = ref.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * strength * 2;
    const y = ((e.clientY - r.top) / r.height - 0.5) * strength * 2;
    innerRef.current.style.transform = `translate3d(${x}px,${y}px,0)`;
  };
  const leave = () => {
    if (innerRef.current) innerRef.current.style.transform = "";
  };

  const cls = `group relative inline-flex min-h-12 items-center justify-center gap-3 px-7 py-3.5 text-[0.82rem] font-semibold uppercase tracking-[0.16em] transition-[background,border,box-shadow,color] duration-300 disabled:opacity-40 ${styles[variant]} ${className}`;
  const inner = (
    <span ref={innerRef} className="inline-flex items-center gap-3 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]">
      {children}
    </span>
  );

  return (
    <span ref={ref} onMouseMove={move} onMouseLeave={leave} className="inline-flex" data-cursor="hover">
      {href?.startsWith("#") ? (
        // In-page anchor: plain <a> so SmoothScroll handles it (offset + mobile target).
        <a href={href} className={cls} aria-label={ariaLabel} onClick={onClick}>
          {inner}
        </a>
      ) : href ? (
        <Link href={href} className={cls} aria-label={ariaLabel} onClick={onClick}>
          {inner}
        </Link>
      ) : (
        <button type={type} className={cls} onClick={onClick} aria-label={ariaLabel} disabled={disabled}>
          {inner}
        </button>
      )}
    </span>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}
