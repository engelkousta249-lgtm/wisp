import Image from "next/image";
import { BARBERS } from "@/lib/barbers";
import { WEEKDAY_SHORT } from "@/lib/hours";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";

export function Barbers({ barbers = BARBERS }: { barbers?: typeof BARBERS }) {
  return (
    <section id="barbers" aria-labelledby="barbers-title" className="relative border-t border-line bg-ink-2 py-14 md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading
          id="barbers-title"
          index="04"
          eyebrow="Η ομάδα"
          title={<>Οι <span className="text-outline">barbers</span></>}
          intro="Good cuts, good people. Διάλεξε τον barber σου στην κράτηση ή άσε το σύστημα να βρει την πρώτη ελεύθερη ώρα."
        />
        <ul className="grid gap-5 sm:grid-cols-2 lg:max-w-5xl">
          {barbers.map((b, i) => (
            <Reveal as="li" key={b.id} delay={i * 0.08}>
              <article className="group relative">
                <div className="relative aspect-[4/5] overflow-hidden bg-ink-3">
                  <Image
                    src={b.photo}
                    alt={`${b.name}, ${b.role} στο WISP`}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-expo)] group-hover:scale-[1.04]"
                  />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent" />
                  <div aria-hidden className="led absolute inset-x-6 top-6 opacity-0 transition-opacity duration-700 group-hover:opacity-80" />
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <p className="text-xs uppercase tracking-[0.28em] text-fog">{b.role}</p>
                    <h3 className="mt-1 font-display text-6xl uppercase leading-none">{b.name}</h3>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-x border-b border-line p-5">
                  <p className="text-xs uppercase tracking-[0.22em] text-fog">Ημέρες</p>
                  <p className="shrink-0 text-xs uppercase tracking-[0.14em] text-fg/80">
                    {b.workDays.map((d) => WEEKDAY_SHORT[d]).join(" · ")}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
