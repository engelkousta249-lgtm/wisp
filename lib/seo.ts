import { CONTACT, HOURS as DEFAULT_HOURS, RATING, SITE, type Weekday } from "./config";
import { SERVICES as DEFAULT_SERVICES, type Service } from "./services";

const SCHEMA_DAYS: Record<Weekday, string> = {
  0: "Monday", 1: "Tuesday", 2: "Wednesday", 3: "Thursday", 4: "Friday", 5: "Saturday", 6: "Sunday",
};

/** schema.org HairSalon JSON-LD (rich results: hours, rating, map pin). */
export function businessJsonLd(HOURS: Record<Weekday, { open: string; close: string }[] | null> = DEFAULT_HOURS, SERVICES: Service[] = DEFAULT_SERVICES) {
  const openingHoursSpecification = (Object.keys(HOURS) as unknown as Weekday[]).flatMap((d) =>
    (HOURS[d] ?? []).map((r) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${SCHEMA_DAYS[d]}`,
      opens: r.open,
      closes: r.close,
    })),
  );
  const prices = SERVICES.map((s) => s.price);
  return {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    "@id": `${SITE.url}/#business`,
    name: "WISP · crafted for men",
    alternateName: "WISP Barber Shop Ηράκλειο",
    description:
      "Κουρείο στο Ηράκλειο Κρήτης: ανδρικό κούρεμα, fade, γενειάδα, ξύρισμα. Κλείσε ραντεβού online.",
    url: SITE.url,
    image: `${SITE.url}/opengraph-image`,
    logo: `${SITE.url}/icon.svg`,
    telephone: CONTACT.phoneLandline.tel,
    priceRange: `€${Math.min(...prices)}–€${Math.max(...prices)}`,
    currenciesAccepted: "EUR",
    address: {
      "@type": "PostalAddress",
      streetAddress: CONTACT.addressLine,
      postalCode: CONTACT.postalCode.replace(/\s/g, ""),
      addressLocality: CONTACT.city,
      addressRegion: CONTACT.region,
      addressCountry: CONTACT.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: CONTACT.geo.lat, longitude: CONTACT.geo.lng },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${CONTACT.geo.lat},${CONTACT.geo.lng}`,
    openingHoursSpecification,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: RATING.value.toFixed(1),
      reviewCount: RATING.count,
      bestRating: "5",
      worstRating: "1",
    },
    sameAs: [CONTACT.instagram.url, CONTACT.tiktok.url, CONTACT.facebook.url],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Υπηρεσίες κουρείου",
      itemListElement: SERVICES.map((s) => ({
        "@type": "Offer",
        price: s.price,
        priceCurrency: "EUR",
        itemOffered: { "@type": "Service", name: s.name, description: s.description },
      })),
    },
    areaServed: { "@type": "City", name: "Ηράκλειο" },
  };
}
