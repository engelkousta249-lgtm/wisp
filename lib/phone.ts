/** Zod-free phone helpers (safe to import in client bundles). */

/** Strip spaces/dashes and a +30 / 0030 prefix → "69XXXXXXXX". */
export const normalizePhone = (raw: string) => raw.replace(/[\s\-().]/g, "").replace(/^(\+30|0030)/, "");

export const GREEK_MOBILE = /^69\d{8}$/;
/** Mobile (69…) or Greek landline (2…), 10 digits. Same rule as the DB check. */
export const ANY_GREEK_PHONE = /^(69\d{8}|2\d{9})$/;
