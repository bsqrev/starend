import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/evacor-ui/toaster";
import { suiteThemeScript } from "@/components/suite-chrome/suite-theme";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import "./globals.css";

// Inter with its optical-size axis renders the Inter Display cut at heading sizes.
const inter = Inter({ subsets: ["latin"], axes: ["opsz"], weight: "variable", variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Brandsquare Agency",
  // Nothing in this app should be indexed: the portal is private and previews are
  // shared by link only.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="brand" data-scroll-behavior="smooth" className={`dark ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: suiteThemeScript(THEME_STORAGE_KEY) }} />
      </head>
      <body className="antialiased">
        {children}
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
