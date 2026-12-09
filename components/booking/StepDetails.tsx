"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { detailsSchema } from "@/lib/validation";

export type Details = { phone: string; firstName: string; lastName: string; email: string; note: string; consent: boolean };
export const emptyDetails: Details = { phone: "", firstName: "", lastName: "", email: "", note: "", consent: false };

type Props = {
  value: Details;
  onChange: (d: Details) => void;
  honeypot: string;
  onHoneypot: (v: string) => void;
  serverErrors?: Record<string, string[] | undefined>;
  /** Party size; people 2..N may get a name (optional). */
  party?: number;
  names?: string[];
  onNames?: (names: string[]) => void;
};

export function validateDetails(d: Details) {
  const r = detailsSchema.safeParse(d);
  if (r.success) return {};
  const out: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const k = String(issue.path[0]);
    out[k] ??= issue.message;
  }
  return out;
}

const input =
  "peer h-13 w-full border border-line bg-transparent px-4 pt-4 text-base text-fg outline-none transition-colors placeholder:text-transparent focus:border-fg aria-[invalid=true]:border-danger";

function Field({ id, label, error, children, hint }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="relative">
      {children}
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-4 top-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-fog"
      >
        {label}
      </label>
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-fog">{hint}</p>
      ) : null}
    </div>
  );
}

/** Contact form. Validated with the same Zod schema the server uses. */
export function StepDetails({ value, onChange, honeypot, onHoneypot, serverErrors, party = 1, names = [], onNames }: Props) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const errors = validateDetails(value);
  const err = (k: keyof Details) => (touched[k] ? errors[k] : undefined) ?? serverErrors?.[k]?.[0];
  const set = (k: keyof Details) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));
  const aria = (k: keyof Details) => ({
    "aria-invalid": Boolean(err(k)),
    "aria-describedby": err(k) ? `bk-${k}-err` : undefined,
    onBlur: blur(k),
  });

  return (
    <div className="grid gap-4">
      <Field id="bk-phone" label="Κινητό τηλέφωνο *" error={err("phone")} hint="Για επιβεβαίωση ή αλλαγή, π.χ. 69XXXXXXXX">
        <input id="bk-phone" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} required value={value.phone} onChange={set("phone")} className={input} placeholder="69" {...aria("phone")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="bk-firstName" label="Όνομα *" error={err("firstName")}>
          <input id="bk-firstName" autoComplete="given-name" maxLength={40} required value={value.firstName} onChange={set("firstName")} className={input} {...aria("firstName")} />
        </Field>
        <Field id="bk-lastName" label="Επώνυμο *" error={err("lastName")}>
          <input id="bk-lastName" autoComplete="family-name" maxLength={40} required value={value.lastName} onChange={set("lastName")} className={input} {...aria("lastName")} />
        </Field>
      </div>
      {party > 1 && (
        <fieldset className="grid gap-3 border border-line p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-[0.18em] text-fog">Υπόλοιπα άτομα (προαιρετικό)</legend>
          {Array.from({ length: party - 1 }, (_, i) => (
            <Field key={i} id={`bk-p${i + 2}`} label={`Όνομα · Άτομο ${i + 2}`}>
              <input
                id={`bk-p${i + 2}`}
                maxLength={40}
                value={names[i] ?? ""}
                onChange={(e) => onNames?.(Array.from({ length: party - 1 }, (_, j) => (j === i ? e.target.value : (names[j] ?? ""))))}
                className={input}
              />
            </Field>
          ))}
          <p className="text-xs text-fog">Αρκεί ένα τηλέφωνο, του υπεύθυνου της κράτησης.</p>
        </fieldset>
      )}
      <Field id="bk-email" label="Email (προαιρετικό)" error={err("email")} hint="Θα σου στείλουμε επιβεβαίωση & link ακύρωσης">
        <input id="bk-email" type="email" inputMode="email" autoComplete="email" maxLength={120} value={value.email} onChange={set("email")} className={input} {...aria("email")} />
      </Field>
      <Field id="bk-note" label="Σημείωση (προαιρετικό)" error={err("note")}>
        <textarea id="bk-note" rows={3} maxLength={300} value={value.note} onChange={set("note")} className={`${input} h-auto resize-none pt-7`} {...aria("note")} />
      </Field>

      {/* Honeypot: invisible to people, irresistible to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="bk-website">Website</label>
        <input id="bk-website" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => onHoneypot(e.target.value)} />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-fog">
          <input
            type="checkbox"
            checked={value.consent}
            onChange={(e) => onChange({ ...value, consent: e.target.checked })}
            onBlur={blur("consent")}
            aria-invalid={Boolean(err("consent"))}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer appearance-none border border-line-strong bg-transparent bg-center bg-no-repeat transition-colors checked:border-fg checked:bg-fg checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%230a0a0a%22 stroke-width=%223%22><path d=%22M5 12.5l4.5 4.5L19 7.5%22/></svg>')]"
          />
          <span>
            Αποδέχομαι τους{" "}
            <Link href="/oroi-xrisis" target="_blank" className="text-fg underline underline-offset-4">
              όρους χρήσης
            </Link>{" "}
            και την{" "}
            <Link href="/politiki-aporritou" target="_blank" className="text-fg underline underline-offset-4">
              πολιτική απορρήτου
            </Link>
            . Τα στοιχεία χρησιμοποιούνται μόνο για το ραντεβού σου. *
          </span>
        </label>
        {err("consent") && (
          <p role="alert" className="mt-1.5 pl-8 text-sm text-danger">
            {err("consent")}
          </p>
        )}
      </div>
    </div>
  );
}
