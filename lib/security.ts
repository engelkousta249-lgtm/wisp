/**
 * Small crypto helpers built on Web Crypto, so they run in both the Edge
 * middleware and Node server actions.
 */
const enc = new TextEncoder();

export function authSecret(): string {
  const s = process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD;
  if (s) return s;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV) {
    throw new Error("AUTH_SECRET is not set.");
  }
  return "wisp-dev-secret";
}

/** Admin password. Locally (no env) it is "demo" so the panel can be tried. */
export function adminPassword(): string | null {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  return process.env.VERCEL_ENV ? null : "demo";
}

const toHex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function hmac(data: string, secret = authSecret()): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

/** Constant-time string compare (avoids leaking match length via timing). */
export function safeEqual(a: string, b: string): boolean {
  const ab = enc.encode(a), bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < Math.max(ab.length, bb.length); i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

export const ADMIN_COOKIE = "wisp_admin";
export const ADMIN_TTL_SEC = 60 * 60 * 24 * 30;

export async function createAdminToken(): Promise<string> {
  const exp = Date.now() + ADMIN_TTL_SEC * 1000;
  return `${exp}.${await hmac(`admin.${exp}`)}`;
}

export async function verifyAdminToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(`admin.${exp}`));
}

/** Random URL-safe token (cancel links). */
export function randomToken(bytes = 24): string {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Client IP from proxy headers (Vercel sets x-forwarded-for). */
export function clientIp(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** IPs are hashed before storage (GDPR: no raw IPs in the DB). */
export const ipKey = async (scope: string, ip: string) => `${scope}:${(await hmac(ip)).slice(0, 32)}`;
