import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// Source-level guards: fail when someone adds an admin page, server action or API route without the check it needs.
// Runs from the repository root (pnpm test).

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const GUARD = /\b(requireAdmin|requireSession)\(\)/;
const root = join(process.cwd(), "src", "app");
const files = walk(root).map((f) => f.slice(process.cwd().length + 1));

// The two pages a signed-out person must reach.
const PUBLIC_ADMIN_PAGES = new Set(["src/app/admin/login/page.tsx"]);

export const tests: Array<[string, () => void]> = [
  ["every admin page and layout checks the session on the server", () => {
    const pages = files.filter((f) => f.startsWith("src/app/admin/") && /\/(page|layout)\.tsx$/.test(f) && !PUBLIC_ADMIN_PAGES.has(f));
    assert.ok(pages.length >= 8, "found the admin pages");
    const unguarded = pages.filter((f) => !GUARD.test(readFileSync(f, "utf8")));
    // The (portal) layout guards every page below it, but each page still checks for itself.
    assert.deepEqual(unguarded, []);
  }],
  ["every exported server action checks the session before anything else", () => {
    const actionFiles = files.filter((f) => /\.tsx?$/.test(f) && /^\s*["']use server["']/.test(readFileSync(f, "utf8")));
    assert.ok(actionFiles.length >= 4, "found the action files");
    const bad: string[] = [];
    for (const file of actionFiles) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/export async function (\w+)\([^)]*\)[^{]*\{([\s\S]{0,400})/g)) {
        const [, name, body] = match;
        const firstLines = body!.split("\n").slice(0, 4).join("\n");
        if (!GUARD.test(firstLines)) bad.push(`${file}: ${name}`);
      }
    }
    assert.deepEqual(bad, []);
  }],
  ["no API route is added without being reviewed here", () => {
    const routes = files.filter((f) => f.startsWith("src/app/api/") && f.endsWith("/route.ts")).sort();
    // Public by design: tracking (rate limited, validated), auth (Better Auth), health, and cron (Bearer secret).
    assert.deepEqual(routes, [
      "src/app/api/auth/[...all]/route.ts",
      "src/app/api/cron/retention/route.ts",
      "src/app/api/health/route.ts",
      "src/app/api/track/event/route.ts",
      "src/app/api/track/events/route.ts",
      "src/app/api/track/ping/route.ts",
      "src/app/api/track/route.ts",
    ]);
  }],
  ["the cron route fails closed and the tracking routes are rate limited", () => {
    const cron = readFileSync("src/app/api/cron/retention/route.ts", "utf8");
    assert.match(cron, /CRON_SECRET/);
    assert.match(cron, /timingSafeEqual/);
    for (const route of ["route.ts", "ping/route.ts", "event/route.ts", "events/route.ts"]) {
      assert.match(readFileSync(`src/app/api/track/${route}`, "utf8"), /overLimit|limitCalls/, route);
    }
  }],
];
