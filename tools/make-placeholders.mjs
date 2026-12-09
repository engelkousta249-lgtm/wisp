/**
 * Generates monochrome placeholder photos (gallery + barbers) so the layout
 * is complete before real photos arrive. Replace the .webp files with real
 * photos (same names). Run: npm run placeholders
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const noise = (seed, alpha = 0.18, freq = ".9") => `
  <filter id="n${seed}"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}"/>
  <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${alpha} 0"/></filter>`;
const stone = (seed) => `
  <filter id="s${seed}"><feTurbulence type="fractalNoise" baseFrequency=".008 .02" numOctaves="5" seed="${seed}"/>
  <feColorMatrix values="0 0 0 0 .9  0 0 0 0 .9  0 0 0 0 .88  0 0 0 .55 0"/></filter>`;

function gallery(i, w, h) {
  const seed = i * 7 + 3;
  const leds = Array.from({ length: 3 + (i % 3) }, (_, k) => {
    const y = 60 + k * (h * 0.06);
    const x1 = (k * 137 + i * 61) % (w * 0.4);
    return `<rect x="${x1}" y="${y}" width="${w * 0.55}" height="3" fill="#eef3ff" opacity="${0.85 - k * 0.18}" filter="url(#g)"/>`;
  }).join("");
  const variant = i % 4;
  const shape =
    variant === 0
      ? `<rect x="${w * 0.55}" y="0" width="${w * 0.45}" height="${h}" fill="#bdbab3" filter="url(#s${seed})"/>
         <rect x="${w * 0.12}" y="${h * 0.55}" width="${w * 0.3}" height="${h * 0.28}" rx="18" fill="#060606"/>
         <rect x="${w * 0.24}" y="${h * 0.83}" width="${w * 0.06}" height="${h * 0.12}" fill="#111"/>`
      : variant === 1
        ? `<rect x="0" y="${h * 0.6}" width="${w}" height="${h * 0.4}" fill="#141414"/>
           <rect x="${w * 0.1}" y="${h * 0.25}" width="${w * 0.22}" height="${h * 0.32}" fill="#2a2a2a" stroke="#555" stroke-width="2"/>
           <rect x="${w * 0.4}" y="${h * 0.25}" width="${w * 0.22}" height="${h * 0.32}" fill="#2a2a2a" stroke="#555" stroke-width="2"/>
           <rect x="${w * 0.7}" y="${h * 0.25}" width="${w * 0.22}" height="${h * 0.32}" fill="#2a2a2a" stroke="#555" stroke-width="2"/>`
        : variant === 2
          ? `<circle cx="${w * 0.5}" cy="${h * 0.45}" r="${w * 0.22}" fill="#1c1c1c"/>
             <rect x="${w * 0.22}" y="${h * 0.62}" width="${w * 0.56}" height="${h * 0.5}" rx="${w * 0.2}" fill="#151515"/>`
          : `<rect x="0" y="0" width="${w * 0.4}" height="${h}" fill="#c9c6bf" filter="url(#s${seed})"/>
             <path d="M${w * 0.55} ${h * 0.3} L${w * 0.85} ${h * 0.7} M${w * 0.85} ${h * 0.3} L${w * 0.55} ${h * 0.7}" stroke="#d8dbe2" stroke-width="10"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>${noise(seed)}${stone(seed)}
      <filter id="g" x="-10%" y="-400%" width="120%" height="900%"><feGaussianBlur stdDeviation="6"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="v" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#262626"/><stop offset="1" stop-color="#050505"/></radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#v)"/>
    ${shape}${leds}
    <rect width="100%" height="100%" filter="url(#n${seed})"/>
    <text x="40" y="${h - 40}" font-family="Arial, sans-serif" font-size="22" letter-spacing="6" fill="#ffffff" opacity=".55">WISP · PHOTO ${String(i).padStart(2, "0")}</text>
  </svg>`;
}

function barber(i, w = 1000, h = 1250) {
  const seed = 100 + i;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>${noise(seed, 0.16)}${stone(seed)}
      <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2b2b"/><stop offset="1" stop-color="#0b0b0b"/></linearGradient>
      <radialGradient id="l" cx="50%" cy="20%" r="60%"><stop offset="0" stop-color="#dfe9ff" stop-opacity=".25"/><stop offset="1" stop-color="#dfe9ff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="#bcb9b2" filter="url(#s${seed})"/>
    <rect width="100%" height="100%" fill="#000" opacity=".55"/>
    <rect width="100%" height="100%" fill="url(#l)"/>
    <circle cx="${w / 2}" cy="${h * 0.38}" r="${w * 0.17}" fill="url(#b)"/>
    <path d="M${w * 0.14} ${h} C ${w * 0.16} ${h * 0.66}, ${w * 0.84} ${h * 0.66}, ${w * 0.86} ${h} Z" fill="url(#b)"/>
    <rect width="100%" height="100%" filter="url(#n${seed})"/>
    <text x="${w / 2}" y="${h * 0.12}" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" letter-spacing="8" fill="#fff" opacity=".6">PHOTO SOON</text>
  </svg>`;
}

mkdirSync("public/images/gallery", { recursive: true });
mkdirSync("public/images/barbers", { recursive: true });
const sizes = [[1200, 1500], [1500, 1000], [1200, 1500], [1200, 1500], [1500, 1000], [1200, 1500], [1500, 1000], [1200, 1500]];
for (const [i, [w, h]] of sizes.entries()) {
  const n = String(i + 1).padStart(2, "0");
  await sharp(Buffer.from(gallery(i + 1, w, h))).webp({ quality: 72 }).toFile(`public/images/gallery/${n}.webp`);
}
for (const [i, id] of ["kostas", "barber-2", "barber-3"].entries()) {
  await sharp(Buffer.from(barber(i))).webp({ quality: 72 }).toFile(`public/images/barbers/${id}.webp`);
}
console.log("✔ placeholders written to public/images/");
