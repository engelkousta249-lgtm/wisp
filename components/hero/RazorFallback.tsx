/**
 * Static razor illustration: shown instantly (SSR), while the 3D scene
 * loads, and permanently when WebGL is unavailable, on low-end devices or
 * with prefers-reduced-motion. Same pose as the 3D model.
 */
export function RazorFallback({ className = "", idPrefix = "rf" }: { className?: string; idPrefix?: string }) {
  const id = (n: string) => `${idPrefix}-${n}`;
  return (
    <svg viewBox="-90 20 660 190" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id("chrome")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".28" stopColor="#8d9097" />
          <stop offset=".5" stopColor="#f4f6fa" />
          <stop offset=".72" stopColor="#3d3f44" />
          <stop offset="1" stopColor="#c9ccd2" />
        </linearGradient>
        <linearGradient id={id("handle")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2a2a" />
          <stop offset=".35" stopColor="#0c0c0c" />
          <stop offset="1" stopColor="#030303" />
        </linearGradient>
        <linearGradient id={id("shine")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="rotate(-15 250 100)">
        <path
          d="M272 100Q272 80 250 80C150 75 30 78-35 85Q-55 88-55 100Q-55 112-35 115C30 122 150 125 250 120Q272 120 272 100Z"
          fill={`url(#${id("handle")})`}
          stroke="#2f2f2f"
          strokeWidth="1"
        />
        <path d="M240 84C150 80 40 82-30 89" stroke={`url(#${id("shine")})`} strokeWidth="2" fill="none" />
        <circle cx="-36" cy="100" r="4" fill={`url(#${id("chrome")})`} />
      </g>
      <path
        d="M232 105L280 105Q292 106 298 126L305 130Q410 136 505 127Q528 124 528 98Q528 74 505 72L305 72Q290 72 282 83L250 86L232 88Q220 96 232 105Z"
        fill={`url(#${id("chrome")})`}
        stroke="#e9ecf2"
        strokeWidth=".6"
      />
      <path d="M306 128Q410 134 505 125" stroke="#fff" strokeOpacity=".8" strokeWidth="1.4" fill="none" />
      <circle cx="250" cy="100" r="8" fill={`url(#${id("chrome")})`} stroke="#555" strokeWidth=".8" />
    </svg>
  );
}
