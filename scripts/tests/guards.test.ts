import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { exportsOf, isActionFile, stripNoise, unguarded, usesSessionOnly } from "./guard-parser";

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
// Every source file in src/, for the checks that must not depend on where someone puts a file.
const allSource = walk(join(process.cwd(), "src")).map((f) => f.slice(process.cwd().length + 1)).filter((f) => /\.(t|j)sx?$/.test(f));

/** Only these may use the weaker requireSession: signing out and changing a temporary password. */
const SESSION_ONLY_PAGES = new Set(["src/app/admin/change-password/page.tsx"]);
const SESSION_ONLY_ACTIONS = new Set(["signOutAction", "changePassword"]);

const KNOWN_ACTION_FILES = [
  "src/app/admin/(portal)/admins/actions.ts",
  "src/app/admin/(portal)/library/actions.ts",
  "src/app/admin/actions.ts",
  "src/app/admin/change-password/actions.ts",
];

// The two pages a signed-out person must reach.
const PUBLIC_ADMIN_PAGES = new Set(["src/app/admin/login/page.tsx"]);

export const tests: Array<[string, () => void]> = [
  ["every admin page and layout checks the session before anything else", () => {
    const pages = files.filter((f) => f.startsWith("src/app/admin/") && /\/(page|layout)\.(t|j)sx?$/.test(f) && !PUBLIC_ADMIN_PAGES.has(f));
    assert.ok(pages.length >= 8, "found the admin pages");
    const bad = pages.filter((f) => {
      const source = readFileSync(f, "utf8");
      return exportsOf(source, { onlyDefault: true }).functions.length !== 1 || unguarded(source, { onlyDefault: true }).length > 0;
    });
    assert.deepEqual(bad, []);
    // Pages use requireAdmin, which also holds back accounts still on a temporary password.
    const weak = pages.filter((f) => !SESSION_ONLY_PAGES.has(f) && usesSessionOnly(readFileSync(f, "utf8"), { onlyDefault: true }).length > 0);
    assert.deepEqual(weak, []);
  }],
  ["no server action lives anywhere but the four reviewed files, and there are no admin route handlers", () => {
    // Catches an inline "use server" inside a page or component, and an action file placed outside src/app.
    const actionFiles = allSource.filter((f) => isActionFile(readFileSync(f, "utf8"))).sort();
    assert.deepEqual(actionFiles, [...KNOWN_ACTION_FILES].sort());
    assert.deepEqual(files.filter((f) => f.startsWith("src/app/admin/") && /\/route\.(t|j)sx?$/.test(f)), []);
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
      for (const name of usesSessionOnly(source)) if (!SESSION_ONLY_ACTIONS.has(name)) bad.push(`${file}: ${name} uses requireSession, which skips the temporary-password gate`);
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
  ["a second declarator and a scanner that loses sync are reported, not skipped", () => {
    assert.ok(exportsOf("export const a = async () => {\n  await requireAdmin();\n}, b = async () => {\n  return 1;\n};").unrecognised.some((t) => /second declarator/.test(t)));
    // A regex literal opens a "string" in the scanner and swallows the rest of the file, hiding the second export.
    const desync = "export async function one() {\n  await requireAdmin();\n  const r = /'/;\n}\nexport async function two() {\n  return 1;\n}\n// don't";
    assert.ok(exportsOf(desync).unrecognised.some((t) => /lost sync/.test(t)), "desync noticed");
  }],
  ["requireSession is told apart from requireAdmin", () => {
    assert.deepEqual(usesSessionOnly("export async function a() {\n  await requireSession();\n}"), ["a"]);
    assert.deepEqual(usesSessionOnly("export async function a() {\n  const s = await requireAdmin();\n}"), []);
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
      // The result is kept and acted on: `const x = await limiter(...); if (x...) return ...`.
      assert.match(code, /const\s+(\w+)\s*=\s*await\s+(?:overLimit|limitCalls)\([\s\S]*?\);\s*if\s*\(\s*\1\b[^)]*\)\s*return\b/, `${route} uses the limiter's answer`);
    }
  }],
];
