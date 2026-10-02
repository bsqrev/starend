import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { exportsOf, isActionFile, stripNoise, unguarded } from "./guard-parser";

// Source-level guards: fail when someone adds an admin page, server action or API route without the check it needs.
// Runs from the repository root (pnpm test).

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const root = join(process.cwd(), "src", "app");
const files = walk(root).map((f) => f.slice(process.cwd().length + 1));

// The two pages a signed-out person must reach.
const PUBLIC_ADMIN_PAGES = new Set(["src/app/admin/login/page.tsx"]);

export const tests: Array<[string, () => void]> = [
  ["every admin page and layout checks the session before anything else", () => {
    const pages = files.filter((f) => f.startsWith("src/app/admin/") && /\/(page|layout)\.tsx$/.test(f) && !PUBLIC_ADMIN_PAGES.has(f));
    assert.ok(pages.length >= 8, "found the admin pages");
    const bad = pages.filter((f) => {
      const source = readFileSync(f, "utf8");
      return exportsOf(source, { onlyDefault: true }).functions.length !== 1 || unguarded(source, { onlyDefault: true }).length > 0;
    });
    assert.deepEqual(bad, []);
  }],
  ["every exported server action checks the session before anything else, and every export is understood", () => {
    const actionFiles = files.filter((f) => /\.tsx?$/.test(f) && isActionFile(readFileSync(f, "utf8")));
    assert.ok(actionFiles.length >= 4, "found the action files");
    const bad: string[] = [];
    let count = 0;
    for (const file of actionFiles) {
      const source = readFileSync(file, "utf8");
      const found = exportsOf(source);
      count += found.functions.length;
      for (const name of unguarded(source)) bad.push(`${file}: ${name} is not guarded first`);
      for (const text of found.unrecognised) bad.push(`${file}: unrecognised export: ${text}`);
    }
    assert.deepEqual(bad, []);
    assert.equal(count, 12, `parsed ${count} actions; update this number when an action is added or removed`);
  }],
  ["the guard checker itself: what it accepts and what it rejects", () => {
    const fn = (body: string, head = "export async function a(id: string)") => `${head} {\n${body}\n}`;
    // accepted
    assert.deepEqual(unguarded(fn("  const session = await requireAdmin();\n  return 1;", "export async function a(id: string): Promise<{ ok: true }>")), []);
    assert.deepEqual(unguarded(`export const b = async (id: string) => {\n  await requireSession();\n};`), []);
    assert.deepEqual(unguarded(`export const b2 = async function (id: string) {\n  await requireSession();\n};`), []);
    assert.deepEqual(unguarded(`export const b3 = async id => {\n  await requireSession();\n};`), []);
    assert.deepEqual(unguarded(`export default async function P({ params }: { params: Promise<{ id: string }> }) {\n  await requireAdmin();\n}`, { onlyDefault: true }), []);
    assert.deepEqual(unguarded(fn("  const s = await requireAdmin();", "export async function d(x = g())")), []);
    // rejected: guard in a comment or a string, guard second
    assert.deepEqual(unguarded(fn("  // await requireAdmin();\n  return 1;")), ["a"]);
    assert.deepEqual(unguarded(fn('  const x = "await requireAdmin();";')), ["a"]);
    assert.deepEqual(unguarded(fn("  await prisma.thing.delete({ where: { id } });\n  await requireAdmin();")), ["a"]);
    // rejected: unguarded arrows, including expression bodies that must not borrow the next function's body
    assert.deepEqual(unguarded(`export const f = async (id: string) => {\n  return 1;\n};`), ["f"]);
    assert.deepEqual(unguarded(`export const f = async (x: string) => dangerous(x);\n\nexport async function g() {\n  await requireAdmin();\n}`), ["f"]);
    assert.deepEqual(unguarded(`export const f = async x => dangerous(x);`), ["f"]);
    assert.deepEqual(unguarded(`export const f = async function (x) {\n  return 1;\n};`), ["f"]);
    assert.deepEqual(unguarded(`export default async () => {\n  return 1;\n};`), ["default"]);
    assert.deepEqual(unguarded(fn("  return 1;", "export async function h(x = k())")), ["h"]);
    // a string containing /* must not swallow code up to some later */
    assert.deepEqual(unguarded(`const glob = "src/**/*.ts";\nexport async function z() {\n  return 1;\n}\n/* later */`), ["z"]);
    assert.ok(!/dangerous/.test(stripNoise('const a = "x"; // dangerous\n/* dangerous */ const b = `dangerous`;')));
  }],
  ["exports the checker does not understand fail instead of being skipped", () => {
    for (const source of [
      "export { thing };",
      "export const wrapped = wrap(async () => 1);",
      "export function sync() { return 1; }",
      "export default somethingElse;",
    ]) {
      assert.ok(exportsOf(source).unrecognised.length > 0, source);
    }
    assert.deepEqual(exportsOf("export type A = { a: 1 };\nexport interface B {}").unrecognised, []);
  }],
  ["a file counts as a server-action file with a comment before the directive, or an inline directive", () => {
    assert.ok(isActionFile('"use server";\nexport async function a() {}'));
    assert.ok(isActionFile('// actions for leads\n/* more */\n"use server";\nexport async function a() {}'));
    assert.ok(isActionFile('export async function a() {\n  "use server";\n}'));
    assert.equal(isActionFile('export const x = "use server";'), false);
    assert.equal(isActionFile('// "use server"\nexport const x = 1;'), false);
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
  ["the cron route fails closed and the tracking routes call the limiter", () => {
    const cron = stripNoise(readFileSync("src/app/api/cron/retention/route.ts", "utf8"));
    assert.match(cron, /process\.env\.CRON_SECRET/);
    assert.match(cron, /timingSafeEqual\(/);
    assert.match(cron, /if\s*\(\s*!secret\s*\)\s*return false/, "no secret configured means nobody is let in");
    for (const route of ["route.ts", "ping/route.ts", "event/route.ts", "events/route.ts"]) {
      const code = stripNoise(readFileSync(`src/app/api/track/${route}`, "utf8"));
      assert.match(code, /await\s+(overLimit|limitCalls)\(/, `${route} awaits the limiter`);
    }
  }],
];
