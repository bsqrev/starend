import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Same as the other Brandsquare apps: keep Prisma out of the server bundle.
  // better-auth must stay bundled (it is ESM-only; see chat.bsq.ltd).
  serverExternalPackages: ["@prisma/client"],
  async headers() {
    const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };
    return [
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
    ];
  },
};

export default nextConfig;
