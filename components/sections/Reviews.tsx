import { CONTACT, RATING } from "@/lib/config";
import { REVIEWS } from "@/lib/reviews";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Stars } from "@/components/ui/RatingBadge";

const MONTHS = ["Ιαν", "Φεβ", "Μαρ", "Απρ", "Μάι", "Ιούν", "Ιούλ", "Αύγ", "Σεπ", "Οκτ", "Νοέ", "Δεκ"];
const fmtMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return y && m ? `${MONTHS[m - 1]} ${y}` : "";
};

/** Only real Google reviews from lib/reviews.ts, never invented ones. */
export function Reviews() {
  const reviews = REVIEWS.filter((r) => r.author && r.text);
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="relative border-t border-line bg-ink py-14 md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading id="reviews-title" index="05" eyebrow="Κριτικές Google" title={<>No bad <span className="text-outline">vibes</span></>} />

        <Reveal className="flex flex-col gap-8 border-y border-line py-10 md:flex-row md:items-center md:justify-between">
          <div className="flex items-end gap-6">
            <span className="font-display text-[clamp(6rem,16vw,11rem)] leading-[0.8]">{RATING.value.toFixed(1)}</span>
            <div className="pb-2">
              <Stars className="h-6 w-6 text-fg" />
              <p className="mt-3 text-fog">
                από <span className="text-fg">{RATING.count}</span> κριτικές στο Google
              </p>
            </div>
          </div>
          <a
            href={CONTACT.googleReviewsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-12 items-center gap-3 self-start border border-line-strong px-6 text-[0.8rem] font-semibold uppercase tracking-[0.16em] transition-colors hover:border-fg hover:bg-white/5 md:self-auto"
          >
            Δες όλες στο Google <span aria-hidden className="transition-transform group-hover:translate-x-1">↗</span>
          </a>
        </Reveal>

        {reviews.length > 0 && (
          <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r, i) => (
              <Reveal as="li" key={`${r.author}-${i}`} delay={(i % 3) * 0.08}>
                <figure className="flex h-full flex-col border border-line p-7">
                  <Stars className="h-4 w-4 text-fg" />
                  <span className="sr-only">{r.rating} από 5</span>
                  <blockquote className="mt-5 flex-1 text-lg leading-relaxed text-fg/90">“{r.text}”</blockquote>
                  <figcaption className="mt-6 flex items-center justify-between border-t border-line pt-4 text-sm">
                    <span className="font-medium">{r.author}</span>
                    <span className="text-fog">{fmtMonth(r.date)} · Google</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
