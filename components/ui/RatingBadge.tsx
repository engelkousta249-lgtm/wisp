import { CONTACT, RATING } from "@/lib/config";

export function Stars({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} viewBox="0 0 20 20" className={className} fill="currentColor">
          <path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z" />
        </svg>
      ))}
    </span>
  );
}

/** "Google 5.0 ★ (132)": links to the real Google reviews. */
export function RatingBadge({ className = "" }: { className?: string }) {
  return (
    <a
      href={CONTACT.googleReviewsUrl}
      target="_blank"
      rel="noopener noreferrer"
      data-cursor="hover"
      className={`group inline-flex items-center gap-3 border border-line bg-white/[0.03] px-4 py-2.5 backdrop-blur-sm transition-colors hover:border-line-strong ${className}`}
      aria-label={`Βαθμολογία Google ${RATING.value.toFixed(1)} από 5, ${RATING.count} κριτικές`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3zM12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22zM6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9zM12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6z" opacity=".9" />
      </svg>
      <span className="font-display text-xl leading-none tracking-wide">{RATING.value.toFixed(1)}</span>
      <Stars />
      <span className="text-xs text-fog transition-colors group-hover:text-fg">({RATING.count})</span>
    </a>
  );
}
