/**
 * WISP wordmark: sharp condensed letters + the "X / scissors" accent.
 * TODO(owner): if you have the official logo as SVG, replace this markup.
 */
export function ScissorsX({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M4 4 L20 20" strokeLinecap="square" />
      <path d="M20 4 L4 20" strokeLinecap="square" />
      <circle cx="4.2" cy="19.8" r="2.4" />
      <circle cx="19.8" cy="19.8" r="2.4" />
    </svg>
  );
}

export function Wordmark({ className = "", withTag = false }: { className?: string; withTag?: boolean }) {
  return (
    <span className={`inline-flex flex-col leading-none ${className}`}>
      <span className="flex items-center gap-[0.18em] font-display tracking-[0.12em]">
        WISP
        <ScissorsX className="h-[0.5em] w-[0.5em] -translate-y-[0.04em] text-glow" />
      </span>
      {withTag && (
        <span className="mt-1 text-[0.22em] font-medium uppercase tracking-[0.42em] text-fog">crafted for men</span>
      )}
    </span>
  );
}
