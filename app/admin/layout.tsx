import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "WISP Admin",
  robots: { index: false, follow: false },
  // Installable app that opens straight to /admin (separate from the public site's manifest).
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "WISP Admin", statusBarStyle: "black" },
  icons: { icon: "/icon.svg", apple: "/admin-apple-icon.png" },
};

export const viewport: Viewport = { themeColor: "#0a0a0a", viewportFit: "cover" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-[100svh] bg-ink pt-[env(safe-area-inset-top)] text-fg">{children}</div>;
}
