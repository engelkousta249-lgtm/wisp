import { ImageResponse } from "next/og";

// Latin-only text: the built-in OG font has no Greek glyphs.
export const alt = "WISP, crafted for men. Barber shop in Heraklion, Crete";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "radial-gradient(70% 60% at 50% 45%, #1d2230 0%, #0a0a0a 70%)",
          color: "#f5f5f4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ height: 2, width: 520, background: "linear-gradient(90deg, transparent, #dfe9ff, transparent)", boxShadow: "0 0 24px #dfe9ff" }} />
          <div style={{ height: 2, width: 320, marginLeft: 420, background: "linear-gradient(90deg, transparent, #dfe9ff, transparent)", opacity: 0.6 }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 210, fontWeight: 900, letterSpacing: 24, lineHeight: 1 }}>WISP</div>
          <div style={{ fontSize: 44, letterSpacing: 14, color: "#a3a3a3", marginTop: 12 }}>CRAFTED FOR MEN</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#d4d4d4" }}>
          <span>Barber shop · Heraklion, Crete</span>
          <span>5.0 / 5 on Google</span>
        </div>
      </div>
    ),
    size,
  );
}
