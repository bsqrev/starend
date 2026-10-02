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

const GUARD_FIRST = /^(?:const\s+\w+\s*=\s*)?await\s+(?:requireAdmin|requireSession)\(\)\s*;/;

/** Comments and string contents removed, so a guard mentioned in either can never count as a guard. */
export function stripNoise(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:\\])\/\/[^\n]*/g, "$1")
    .replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""')
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");
}

/** Index just past the matching close for the open bracket at `open`. */
function closeOf(text: string, open: number, openCh: string, closeCh: string): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === openCh) depth++;
    else if (text[i] === closeCh && --depth === 0) return i + 1;
  }
  return -1;
}

/** The first statement of every exported async function, arrow function or default export in `source`. */
export function exportedFunctionStarts(source: string): Array<{ name: string; first: string }> {
  const text = stripNoise(source);
  const found: Array<{ name: string; first: string }> = [];
  const heads = /export\s+(?:default\s+)?async\s+function\s*(\w*)\s*\(|export\s+const\s+(\w+)\s*(?::[^=]+)?=\s*async\s*\(/g;
  for (const m of text.matchAll(heads)) {
    const name = m[1] || m[2] || "default";
    const openParen = m.index! + m[0].length - 1;
    let i = closeOf(text, openParen, "(", ")");
    if (i < 0) continue;
    // Skip an optional return type and "=>" to reach the body's "{", ignoring braces inside <...> and (...).
    let angle = 0;
    for (; i < text.length; i++) {
      const c = text[i]!;
      if (c === "<") angle++;
      else if (c === ">" && text[i - 1] !== "=") angle--;
      else if (c === "(") i = closeOf(text, i, "(", ")") - 1;
      else if (c === "{" && angle <= 0) break;
    }
    found.push({ name, first: text.slice(i + 1).trimStart() });
  }
  return found;
}

export function unguarded(source: string): string[] {
  return exportedFunctionStarts(source).filter((fn) => !GUARD_FIRST.test(fn.first)).map((fn) => fn.name);
}

const root = join(process.cwd(), "src", "app");
const files = walk(root).map((f) => f.slice(process.cwd().length + 1));

// The two pages a signed-out person must reach.
const PUBLIC_ADMIN_PAGES = new Set(["src/app/admin/login/page.tsx"]);

export const tests: Array<[string, () => void]> = [
  ["every admin page and layout checks the session before anything else", () => {
    const pages = files.filter((f) => f.startsWith("src/app/admin/") && /\/(page|layout)\.tsx$/.test(f) && !PUBLIC_ADMIN_PAGES.has(f));
    assert.ok(pages.length >= 8, "found the admin pages");
    const bad = pages.filter((f) => unguarded(readFileSync(f, "utf8")).length > 0 || exportedFunctionStarts(readFileSync(f, "utf8")).length === 0);
    assert.deepEqual(bad, []);
  }],
  ["every exported server action checks the session before anything else", () => {
    const actionFiles = files.filter((f) => /\.tsx?$/.test(f) && /^\s*["']use server["']/.test(readFileSync(f, "utf8")));
    assert.ok(actionFiles.length >= 4, "found the action files");
    const bad: string[] = [];
    for (const file of actionFiles) for (const name of unguarded(readFileSync(file, "utf8"))) bad.push(`${file}: ${name}`);
    assert.deepEqual(bad, []);
    const count = actionFiles.reduce((n, f) => n + exportedFunctionStarts(readFileSync(f, "utf8")).length, 0);
    assert.equal(count, 12, `parsed ${count} actions; update this number when an action is added or removed`);
  }],
  ["the guard checker itself: what it accepts and what it rejects", () => {
    const ok = `"use server";\nexport async function a(id: string): Promise<{ ok: true }> {\n  const session = await requireAdmin();\n  return { ok: true };\n}`;
    assert.deepEqual(unguarded(ok), []);
    assert.deepEqual(unguarded(`export const b = async (id: string) => {\n  await requireSession();\n};`), []);
    assert.deepEqual(unguarded(`export default async function P({ params }: { params: Promise<{ id: string }> }) {\n  await requireAdmin();\n}`), []);
    assert.deepEqual(unguarded(`export async function d(x = g()) {\n  const s = await requireAdmin();\n}`), []);
    // guard only in a comment or a string
    assert.deepEqual(unguarded(`export async function c() {\n  // await requireAdmin();\n  return 1;\n}`), ["c"]);
    assert.deepEqual(unguarded(`export async function c() {\n  const x = "await requireAdmin();";\n}`), ["c"]);
    // guard present but not first
    assert.deepEqual(unguarded(`export async function e(id: string) {\n  await prisma.thing.delete({ where: { id } });\n  await requireAdmin();\n}`), ["e"]);
    // arrow function export without a guard, and a default parameter containing ()
    assert.deepEqual(unguarded(`export const f = async (id: string) => {\n  return 1;\n};`), ["f"]);
    assert.deepEqual(unguarded(`export async function g(x = h()) {\n  return 1;\n}`), ["g"]);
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
