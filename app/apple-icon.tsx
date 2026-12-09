import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="120" height="120" viewBox="0 0 64 64">
          <path d="M12 12 L52 52 M52 12 L12 52" stroke="#f5f5f4" strokeWidth="3.4" fill="none" />
          <circle cx="12.5" cy="51.5" r="6" stroke="#dfe9ff" strokeWidth="3" fill="none" />
          <circle cx="51.5" cy="51.5" r="6" stroke="#dfe9ff" strokeWidth="3" fill="none" />
        </svg>
      </div>
    ),
    size,
  );
}
