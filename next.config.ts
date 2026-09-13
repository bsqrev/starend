import type { NextConfig } from "next";
import leads from "./data/leads.json";
import type { Lead } from "./lib/types";

const config: NextConfig = {
  async rewrites() {
    // A lead with its own hostname gets its preview at the root of that domain.
    return {
      beforeFiles: (leads as Lead[]).flatMap((lead) =>
        lead.host
          ? [{ source: "/", has: [{ type: "host" as const, value: lead.host }], destination: `/preview/${lead.slug}` }]
          : [],
      ),
      afterFiles: [],
      fallback: [],
    };
  },
};

export default config;
