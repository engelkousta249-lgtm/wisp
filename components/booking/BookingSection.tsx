import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Effective } from "@/lib/shop-settings";
import { BookingWizard } from "./BookingWizard";

export function BookingSection({ eff }: { eff: Effective }) {
  return (
    <section id="booking" aria-labelledby="booking-title" className="relative border-t border-line bg-ink py-14 md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeading
          id="booking-title"
          index="01"
          eyebrow="Online κράτηση"
          title={<>Κλείσε <span className="text-outline">ραντεβού</span></>}
          intro="Λιγότερο από ένα λεπτό, και για παρέα έως 4 άτομα. Βλέπεις μόνο τις ώρες που είναι πραγματικά ελεύθερες και παίρνεις επιβεβαίωση αμέσως."
        />
        <BookingWizard services={eff.services} barbers={eff.barbers} />
      </div>
    </section>
  );
}
