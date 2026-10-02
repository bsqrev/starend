import type { NextConfig } from "next";

// trybsq.com itself belongs to the agency site; this app only owns /web/<slug> (lead
// previews) and /admin/*. Anyone landing on the bare domain, or on /web with no lead,
// goes to brandsquare.agency.
const ROOT_REDIRECT_URL = process.env.ROOT_REDIRECT_URL || "https://brandsquare.agency";

const nextConfig: NextConfig = {
  // Same as the other Brandsquare apps: keep Prisma out of the server bundle.
  // better-auth must stay bundled (it is ESM-only; see chat.bsq.ltd).
  serverExternalPackages: ["@prisma/client"],
  async redirects() {
    return [
      { source: "/", destination: ROOT_REDIRECT_URL, permanent: false },
      { source: "/web", destination: ROOT_REDIRECT_URL, permanent: false },
    ];
  },
  async headers() {
    const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };
    // Everywhere. No camera, microphone or location for this page or the sites framed in it; the prospect page
    // frames other origins, so there is deliberately no frame-src or full CSP here.
    const baseline = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
      { key: "Strict-Transport-Security", value: "max-age=31536000" },
    ];
    return [
      { source: "/:path*", headers: baseline },
      {
        // The portal itself must never be framed. (It frames other sites; that is unaffected.)
        source: "/admin/:path*",
        headers: [
          noindex,
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
      { source: "/web/:path*", headers: [noindex] },
      // The tracking snippet our rebuild sites load; a short cache so fixes roll out quickly.
      { source: "/embed/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=3600" }] },
    ];
  },
};

export default nextConfig;
