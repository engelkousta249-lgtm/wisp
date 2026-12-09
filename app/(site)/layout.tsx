import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Cursor } from "@/components/layout/Cursor";
import { ConsentBar } from "@/components/consent/ConsentBar";

/** Public site chrome: smooth scroll, grain, custom cursor (not in /admin). */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-fg focus:px-4 focus:py-2 focus:text-ink">
        Μετάβαση στο περιεχόμενο
      </a>
      <SmoothScroll />
      {children}
      <div className="grain" aria-hidden />
      <Cursor />
      <ConsentBar />
    </>
  );
}
