import type { Config } from "tailwindcss";

/*
 * Two palettes, deliberately separate:
 *
 *   ev-*     The admin portal. Evacor design system v1.3, light theme — the same
 *            monochrome values as erp.bsq.ltd (ink button, 3–4px radii, weights
 *            ≤ 500). Hex here rather than CSS variables so opacity modifiers work.
 *
 *   paper, ink, moss, gold, dust, rule
 *            The prospect-facing preview page. Its own pitch design; do not mix
 *            ev-* into it.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "-apple-system", "sans-serif"],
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
        },
        paper: "#EFEDE6",
        ink: "#15201C",
        moss: "#2E4A40",
        gold: "#B58A13",
        dust: "#9B9287",
        rule: "rgba(21, 32, 28, 0.16)",
      },
    },
  },
  plugins: [],
};

export default config;
