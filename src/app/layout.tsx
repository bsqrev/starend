import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Admin portal.
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
// Prospect-facing preview page: Inter with its optical-size axis, which renders the
// Inter Display cut at heading sizes — the typeface careers.bsq.agency uses.
const display = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "Brandsquare · Redesign previews",
  // Nothing in this app should be indexed: the portal is private and previews are
  // shared by link only.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} antialiased`}>{children}</body>
    </html>
  );
}
