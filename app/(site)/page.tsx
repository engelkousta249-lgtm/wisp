import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { StickyBookCta } from "@/components/layout/StickyBookCta";
import { Hero } from "@/components/hero/Hero";
import { BookingSection } from "@/components/booking/BookingSection";
import { Services } from "@/components/sections/Services";
import { Gallery } from "@/components/sections/Gallery";
import { Barbers } from "@/components/sections/Barbers";
import { Reviews } from "@/components/sections/Reviews";
import { Location } from "@/components/sections/Location";
import { businessJsonLd } from "@/lib/seo";
import { getEffective } from "@/lib/settings";

/** Static page; refreshed when the shop saves new hours / prices (revalidateTag) or every 5′. */
export const revalidate = 300;

export default async function Home() {
  const eff = await getEffective();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(businessJsonLd(eff.hours, eff.services)).replace(/</g, "\\u003c") }}
      />
      <Navbar />
      <main id="main">
        <Hero />
        <BookingSection eff={eff} />
        <Services services={eff.services} />
        <Gallery />
        <Barbers barbers={eff.barbers} />
        <Reviews />
        <Location hours={eff.hours} />
      </main>
      <Footer hours={eff.hours} />
      <StickyBookCta />
    </>
  );
}
