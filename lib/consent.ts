/**
 * Cookie consent (client-side). One strictly necessary cookie stores the
 * choice for 6 months: "all" (also loads Google Maps automatically) or
 * "necessary" (nothing third-party until the visitor asks).
 */
export const CONSENT_COOKIE = "wisp_consent";
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 182; // ~6 months
export type Consent = "all" | "necessary";

export const CONSENT_EVENT = "wisp:consent";
export const CONSENT_OPEN_EVENT = "wisp:consent-open";

export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=(all|necessary)`));
  return (m?.[1] as Consent) ?? null;
}

export function saveConsent(v: Consent) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${v}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: v }));
}

/** Footer "Ρυθμίσεις cookies". */
export const openConsentSettings = () => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
