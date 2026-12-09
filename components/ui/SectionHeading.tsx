import { Reveal } from "./Reveal";

/** Eyebrow index + huge condensed title + optional intro. */
export function SectionHeading({
  index,
  eyebrow,
  title,
  intro,
  tone = "dark",
  id,
}: {
  index: string;
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  tone?: "dark" | "light";
  id?: string;
}) {
  const muted = tone === "dark" ? "text-fog" : "text-fog-dark";
  const line = tone === "dark" ? "bg-line-strong" : "bg-line-dark";
  return (
    <div className="mb-8 grid gap-4 md:mb-16 md:grid-cols-12 md:items-end md:gap-6">
      <Reveal className="md:col-span-7">
        <p className={`mb-3 flex items-center gap-4 md:mb-5 text-xs font-medium uppercase tracking-[0.32em] ${muted}`}>
          <span className="tabular-nums">{index}</span>
          <span className={`h-px w-10 ${line}`} aria-hidden />
          {eyebrow}
        </p>
        <h2 id={id} className="font-display text-[clamp(3.2rem,10vw,8.5rem)] uppercase leading-[0.86] tracking-[0.01em]">
          {title}
        </h2>
      </Reveal>
      {intro && (
        <Reveal delay={0.1} className={`max-w-md text-base leading-relaxed md:col-span-5 md:justify-self-end ${muted}`}>
          {intro}
        </Reveal>
      )}
    </div>
  );
}
