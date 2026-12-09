/**
 * Pre-renders the film-grain and stone-wall textures as small seamless tiles.
 * (Live SVG feTurbulence filters are re-rasterized by the browser and cost
 * seconds of main-thread time on phones.) Run: node tools/make-textures.mjs
 */
import sharp from "sharp";

const grain = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
  <filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -.35"/></filter>
  <rect width="100%" height="100%" filter="url(#n)"/></svg>`;

const stone = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480">
  <filter id="s"><feTurbulence type="fractalNoise" baseFrequency=".0125 .03" numOctaves="5" seed="7" stitchTiles="stitch"/>
  <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .09 0"/></filter>
  <rect width="100%" height="100%" filter="url(#s)"/></svg>`;

await sharp(Buffer.from(grain)).webp({ quality: 60, alphaQuality: 60 }).toFile("public/images/grain.webp");
await sharp(Buffer.from(stone)).webp({ quality: 70, alphaQuality: 70 }).toFile("public/images/stone.webp");
console.log("✔ textures written");
