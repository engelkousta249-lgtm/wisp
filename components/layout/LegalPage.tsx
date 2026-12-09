import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

/** Shell for text pages (legal, cancellation): solid navbar + readable prose. */
export function LegalPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <>
      <Navbar home={false} />
      <main id="main" className="mx-auto max-w-3xl px-5 pb-24 pt-[calc(var(--nav-h)+4rem)] md:px-10">
        <h1 className="font-display text-[clamp(3rem,10vw,6rem)] uppercase leading-[0.9]">{title}</h1>
        {updated && <p className="mt-4 text-sm text-fog">Τελευταία ενημέρωση: {updated}</p>}
        <div className="mt-12 space-y-6 text-[1.02rem] leading-relaxed text-fg/85 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-12 [&_h2]:font-condensed [&_h2]:text-3xl [&_h2]:font-extrabold [&_h2]:uppercase [&_h2]:text-fg [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
      </main>
      <Footer prefix="/" />
    </>
  );
}
