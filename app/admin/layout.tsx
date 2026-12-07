import type { Metadata, Viewport } from "next";
import "../globals.css";

/** Staff pages depend on who is signed in, so they must never be built ahead of time or cached. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Staff area", template: "%s — RHS staff" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-dvh bg-paper text-[1rem] leading-normal">{children}</body>
    </html>
  );
}
