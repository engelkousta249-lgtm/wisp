// Generates the admin PWA icons into public/: node tools/make-admin-icons.mjs public
import sharp from "sharp";
const out = process.argv[2];
// WISP mark (crossed razors) on black; maskable keeps it inside the 80% safe zone.
const mark = (size, scale) => {
  const s = size * scale, o = (size - s) / 2, k = s / 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="#0a0a0a"/>
  <g transform="translate(${o} ${o}) scale(${k})">
    <path d="M12 12 L52 52 M52 12 L12 52" stroke="#f5f5f4" stroke-width="3.4" fill="none" stroke-linecap="square"/>
    <circle cx="12.5" cy="51.5" r="6" stroke="#dfe9ff" stroke-width="3" fill="none"/>
    <circle cx="51.5" cy="51.5" r="6" stroke="#dfe9ff" stroke-width="3" fill="none"/>
  </g>
  <text x="${size / 2}" y="${size * 0.93}" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-weight="700" font-size="${size * 0.09}" letter-spacing="${size * 0.02}" fill="#a3a3a3">ADMIN</text>
</svg>`;
};
// Monochrome badge (Android status bar): white on transparent.
const badge = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64">
  <path d="M12 12 L52 52 M52 12 L12 52" stroke="#fff" stroke-width="5" fill="none"/>
  <circle cx="12.5" cy="51.5" r="6" stroke="#fff" stroke-width="4" fill="none"/>
  <circle cx="51.5" cy="51.5" r="6" stroke="#fff" stroke-width="4" fill="none"/>
</svg>`;
await sharp(Buffer.from(mark(192, 0.62))).png().toFile(`${out}/admin-icon-192.png`);
await sharp(Buffer.from(mark(512, 0.62))).png().toFile(`${out}/admin-icon-512.png`);
await sharp(Buffer.from(mark(512, 0.5))).png().toFile(`${out}/admin-icon-maskable-512.png`);
await sharp(Buffer.from(mark(180, 0.62))).png().toFile(`${out}/admin-apple-icon.png`);
await sharp(Buffer.from(badge)).png().toFile(`${out}/admin-badge-96.png`);
console.log("icons ok");
