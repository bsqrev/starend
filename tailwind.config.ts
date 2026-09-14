import type { Config } from "tailwindcss";

/*
 * Two palettes, deliberately separate:
 *
 *   ev-*     The admin portal. Evacor design system v1.3, light theme — the same
 *            monochrome values as erp.bsq.ltd (ink button, 3–4px radii, weights
 *            ≤ 500). Hex here rather than CSS variables so opacity modifiers work.
 *
 *   bsq-*    The prospect-facing preview page. The Brandsquare web system used on
 *            careers.bsq.agency: near-black page, mint accent, glass cards with
 *            10% borders, Inter Display, 6–8px radii. Do not mix ev-* into it.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        ev: {
          page: "#F7F8F7",
          surface: "#FFFFFF",
          subtle: "#FCFDFC",
          fill: "#F1F2F1",
          hover: "#F3F5F4",
          panel: "#ECEEED",
          input: "#EAECEB",
          chip: "#E7EAE9",
          fg: "#111111",
          body: "#3F4644",
          muted: "#6B7472",
          faint: "#A8AEAB",
          btn: { DEFAULT: "#111111", hover: "#000000", fg: "#FFFFFF" },
          danger: "#DC2626",
          success: "#15803D",
          warning: "#B45309",
        },
        bsq: {
          page: "#0A0A0A",
          panel: "#101211",
          heading: "#F7F6F2",
          body: "#9DA3A4",
          accent: "#7AE7CF",
          "on-accent": "#062A27",
          dark: "#062A27",
          deep: "#08084D",
          success: "#3DD68C",
          warning: "#F78F1E",
          error: "#FF5C7A",
          line: "rgba(247, 246, 242, 0.1)",
          "line-strong": "rgba(247, 246, 242, 0.2)",
          glass: "rgba(247, 246, 242, 0.04)",
          "glass-hover": "rgba(247, 246, 242, 0.07)",
        },
      },
      maxWidth: {
        page: "1200px",
      },
    },
  },
  plugins: [],
};

export default config;
