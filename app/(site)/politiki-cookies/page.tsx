import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/layout/LegalPage";
import { ConsentSettingsLink } from "@/components/consent/ConsentBar";

export const metadata: Metadata = {
  title: "Πολιτική cookies",
  description: "Ποια cookies χρησιμοποιεί το WISP, γιατί και για πόσο.",
  alternates: { canonical: "/politiki-cookies" },
};

const ROWS: [name: string, kind: string, purpose: string, duration: string][] = [
  ["wisp_consent", "Απαραίτητο", "Θυμάται την επιλογή σου στη μπάρα cookies.", "6 μήνες"],
  ["wisp_admin", "Απαραίτητο", "Σύνδεση του προσωπικού στη σελίδα διαχείρισης. Δεν μπαίνει σε πελάτες.", "30 ημέρες"],
  ["Cookies Google (π.χ. NID)", "Τρίτου, μόνο με «Αποδοχή»", "Μπαίνουν από την Google όταν φορτώσει ο χάρτης.", "Έως 6 μήνες (κατά Google)"],
];

export default function CookiePolicy() {
  return (
    <LegalPage title="Πολιτική cookies" updated="9 Δεκεμβρίου 2026">
      <p>
        Τα cookies είναι μικρά αρχεία που αποθηκεύει ο browser σου. Στο WISP χρησιμοποιούμε μόνο όσα χρειάζονται για να
        λειτουργεί ο ιστότοπος. Δεν έχουμε analytics, διαφημίσεις ή pixels.
      </p>

      <h2>Ποια cookies</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border border-line text-left text-sm">
          <thead className="bg-white/[0.04] text-xs uppercase tracking-[0.14em] text-fog">
            <tr>
              <th className="px-4 py-3">Cookie</th>
              <th className="px-4 py-3">Είδος</th>
              <th className="px-4 py-3">Σκοπός</th>
              <th className="px-4 py-3">Διάρκεια</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ROWS.map(([n, k, p, d]) => (
              <tr key={n}>
                <td className="px-4 py-3 font-mono text-[0.85rem] text-fg">{n}</td>
                <td className="px-4 py-3">{k}</td>
                <td className="px-4 py-3">{p}</td>
                <td className="px-4 py-3 whitespace-nowrap">{d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Η επιλογή σου</h2>
      <p>
        Με «Μόνο απαραίτητα» δεν φορτώνεται τίποτα από τρίτους. Ο χάρτης εμφανίζεται μόνο αν πατήσεις «Φόρτωση χάρτη». Με
        «Αποδοχή» ο χάρτης φορτώνει αυτόματα. Η επιλογή κρατιέται 6 μήνες και μετά σε ξαναρωτάμε.
      </p>
      <p>
        Μπορείς να την αλλάξεις όποτε θέλεις: <ConsentSettingsLink className="underline underline-offset-4" />.
      </p>
      <p>
        Για τα προσωπικά δεδομένα των κρατήσεων δες την <Link href="/politiki-aporritou">πολιτική απορρήτου</Link>.
      </p>
    </LegalPage>
  );
}
