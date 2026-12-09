import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter, Sofia_Sans_Extra_Condensed } from "next/font/google";
import { SITE } from "@/lib/config";
import "./globals.css";

// No auto fallback for Bebas: next/font's metric-adjusted Arial fallback has
// Greek glyphs and would catch them before Sofia Sans (see --font-display).
const bebas = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
  display: "swap",
  adjustFontFallback: false,
  fallback: [],
});
// Preloaded: Bebas (hero headline = LCP) and Inter (hero copy = FCP).
// Sofia (condensed UI labels, below the fold) loads normally: 2 fewer
// high-priority requests competing with first paint. Its metric-adjusted
// fallback keeps layout shift at zero while it swaps in.
const sofia = Sofia_Sans_Extra_Condensed({
  weight: ["600", "800"],
  subsets: ["greek", "latin"],
  variable: "--font-sofia",
  display: "swap",
  preload: false,
});
const inter = Inter({ subsets: ["greek", "latin"], variable: "--font-inter", display: "swap" });

const title = "WISP · Κουρείο Ηράκλειο | Barber shop · Ανδρικό κούρεμα & Fade";
const description =
  "WISP, crafted for men. Barber shop στο Ηράκλειο Κρήτης (Λεωφ. Δημοκρατίας 59): ανδρικό κούρεμα, fade, γενειάδα, ξύρισμα. 5.0★ στο Google. Κλείσε ραντεβού online σε 30″.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: title, template: "%s · WISP Ηράκλειο" },
  description,
  keywords: ["κουρείο Ηράκλειο", "barber shop Ηράκλειο", "ανδρικό κούρεμα Ηράκλειο", "fade Ηράκλειο", "κουρείο Κρήτη", "WISP"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: SITE.locale,
    url: "/",
    siteName: "WISP",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
  category: "barber shop",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el" className={`${bebas.variable} ${sofia.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
