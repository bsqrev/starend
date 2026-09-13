import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter, Public_Sans } from "next/font/google";
import "./globals.css";

// Admin portal.
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
// Prospect-facing preview page.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Brandsquare · Redesign previews",
  // Nothing in this app should be indexed: the portal is private and previews are
  // shared by link only.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} ${body.variable} antialiased`}>{children}</body>
    </html>
  );
}
