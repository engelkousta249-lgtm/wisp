import type { MetadataRoute } from "next";
import { SITE } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE.url}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.url}/oroi-xrisis`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE.url}/politiki-aporritou`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE.url}/politiki-cookies`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
