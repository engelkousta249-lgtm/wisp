import { SERVICES, type Service } from "@/lib/services";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { ServiceRow } from "./ServiceRow";

/** Light "white wall + stone" section for rhythm against the dark page. */
export function Services({ services = SERVICES }: { services?: Service[] }) {
  return (
    <section id="services" aria-labelledby="services-title" className="stone relative py-14 text-ink md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading
          id="services-title"
          tone="light"
          index="02"
          eyebrow="Υπηρεσίες & τιμές"
          title={<>Τιμές <span className="text-outline-dark">καθαρές</span></>}
          intro="Χωρίς εκπλήξεις. Πάτα σε μια υπηρεσία για να μπει κατευθείαν στην κράτησή σου."
        />
        <Reveal>
          <ul className="border-t border-line-dark">
            {services.map((s, i) => (
              <ServiceRow key={s.id} s={s} index={i} />
            ))}
          </ul>
        </Reveal>
        <p className="mt-6 text-sm text-fog-dark">Οι τιμές περιλαμβάνουν ΦΠΑ. Πληρωμή στο κατάστημα.</p>
      </div>
    </section>
  );
}
