// A small TypeScript-aware scanner used by guards.test.ts. It is not a full parser: it understands just enough
// (comments, strings, template literals, balanced brackets, export forms, function bodies) that a guard written in a
// comment or string cannot count, and that an export it does not understand fails loudly instead of being skipped.

/**
 * Source with comments and the insides of strings and template literals blanked out, in ONE pass so that a string
 * containing "/*" or a comment containing a quote cannot confuse the other. Length and line breaks are preserved.
 */
export function stripNoise(source: string): string {
  let out = "";
  let i = 0;
  const blank = (text: string) => text.replace(/[^\n]/g, " ");
  while (i < source.length) {
    const c = source[i]!;
    const next = source[i + 1];
    if (c === "/" && next === "/") {
      const end = source.indexOf("\n", i);
      const stop = end === -1 ? source.length : end;
      out += blank(source.slice(i, stop));
      i = stop;
    } else if (c === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      const stop = end === -1 ? source.length : end + 2;
      out += blank(source.slice(i, stop));
      i = stop;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < source.length && source[j] !== c) j += source[j] === "\\" ? 2 : 1;
      out += c + blank(source.slice(i + 1, j)) + c;
      i = j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** Index just past the bracket that closes the one at `open`, or -1. */
function closeOf(text: string, open: number, openCh: string, closeCh: string): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === openCh) depth++;
    else if (text[i] === closeCh && --depth === 0) return i + 1;
  }
  return -1;
}

export type ExportedFunction = { name: string; first: string };

/** Which session check a function starts with, or null. Only requireAdmin also enforces the temporary-password gate. */
export function guardKind(first: string): "admin" | "session" | null {
  const m = first.match(/^(?:const\s+\w+\s*=\s*)?await\s+(requireAdmin|requireSession)\(\)\s*;/);
  return m ? (m[1] === "requireAdmin" ? "admin" : "session") : null;
}
export type Exports = { functions: ExportedFunction[]; unrecognised: string[] };

/** What follows the parameter list: skip a return type, then read the body (a block, or an expression after =>). */
function bodyAfterParams(text: string, from: number): string {
  let i = from;
  let angle = 0;
  for (; i < text.length; i++) {
    const c = text[i]!;
    if (c === "(") i = closeOf(text, i, "(", ")") - 1;
    else if (c === "<") angle++;
    else if (c === ">" && text[i - 1] === "=") {
      if (angle > 0) continue; // an arrow inside a type
      const rest = text.slice(i + 1).trimStart();
      return rest.startsWith("{") ? rest.slice(1).trimStart() : rest; // block body, or the expression itself
    } else if (c === ">") angle--;
    else if (c === "{" && angle <= 0) return text.slice(i + 1).trimStart();
    else if (c === ";" && angle <= 0) return "";
  }
  return "";
}

/**
 * Every export of a file: the first statement of each exported async function (declaration, arrow, function
 * expression, default), and any export it does not recognise. With `onlyDefault`, other exports (a page's
 * `dynamic`, `metadata`) are ignored and only the default export is examined.
 */
export function exportsOf(source: string, opts: { onlyDefault?: boolean } = {}): Exports {
  const text = stripNoise(source);
  const functions: ExportedFunction[] = [];
  const unrecognised: string[] = [];
  let seen = 0;
  for (const m of text.matchAll(/(^|[\n;}])\s*export\s+/g)) {
    seen++;
    const start = m.index! + m[0].length;
    const rest = text.slice(start);
    const isDefault = /^default\b/.test(rest);
    if (opts.onlyDefault && !isDefault) continue;
    if (/^(type|interface)\b/.test(rest)) continue;
    let name = "";
    let paramsAt = -1;
    let match: RegExpMatchArray | null;
    if ((match = rest.match(/^(?:default\s+)?async\s+function\s*\*?\s*(\w*)\s*(?:<[^>(]*>)?\s*\(/))) {
      name = match[1] || "default";
      paramsAt = start + match[0].length - 1;
    } else if ((match = rest.match(/^(?:default\s+)?function\s*\*?\s*(\w*)/)) && !opts.onlyDefault) {
      unrecognised.push(`a synchronous function export (${match[1] || "default"}) in an action file`);
      continue;
    } else if ((match = rest.match(/^default\s+async\s*\(/))) {
      name = "default";
      paramsAt = start + match[0].length - 1;
    } else if ((match = rest.match(/^default\s+async\s+(\w+)\s*=>/))) {
      functions.push({ name: "default", first: rest.slice(match[0].length).trimStart().replace(/^\{\s*/, "") });
      continue;
    } else if ((match = rest.match(/^const\s+(\w+)\s*(?::[^=]+)?=\s*async\s*(?:function\s*\w*\s*)?\(/))) {
      name = match[1]!;
      paramsAt = start + match[0].length - 1;
    } else if ((match = rest.match(/^const\s+(\w+)\s*(?::[^=]+)?=\s*async\s+(\w+)\s*=>/))) {
      functions.push({ name: match[1]!, first: rest.slice(match[0].length).trimStart().replace(/^\{\s*/, "") });
      continue;
    } else {
      unrecognised.push(rest.slice(0, 50).split("\n")[0]!);
      continue;
    }
    const after = closeOf(text, paramsAt, "(", ")");
    const first = after < 0 ? "" : bodyAfterParams(text, after);
    functions.push({ name, first });
    // `export const a = async () => {...}, b = async () => {...}`: only the first declarator is read, so refuse the form.
    // (A false alarm fails loudly and is fixed by splitting the declaration, which is the safe direction.)
    if (/^const\b/.test(rest)) {
      const nextExport = rest.slice(1).search(/[\n;}]\s*export\s/);
      const statement = nextExport === -1 ? rest : rest.slice(0, nextExport + 1);
      if (/[})\w]\s*,\s*\w+\s*(?::[^=,]+)?=\s*async\b/.test(statement)) unrecognised.push(`a second declarator in one export const (${name})`);
    }
  }
  // The scanner can lose sync (a regex literal, a nested template) and hide an export. Compare with a plain count.
  const raw = (source.match(/^[ \t]*export\s/gm) ?? []).length;
  if (!opts.onlyDefault && raw !== seen) unrecognised.push(`scanner lost sync: ${raw} export lines in the file, ${seen} seen`);
  return { functions, unrecognised };
}

const GUARD_FIRST = /^(?:const\s+\w+\s*=\s*)?await\s+(?:requireAdmin|requireSession)\(\)\s*;/;

/** Names of exported functions whose first statement is not the session check. */
export function unguarded(source: string, opts: { onlyDefault?: boolean } = {}): string[] {
  return exportsOf(source, opts).functions.filter((fn) => !GUARD_FIRST.test(fn.first)).map((fn) => fn.name);
}

/** Names of exported functions that start with the weaker requireSession (no temporary-password gate). */
export function usesSessionOnly(source: string, opts: { onlyDefault?: boolean } = {}): string[] {
  return exportsOf(source, opts).functions.filter((fn) => guardKind(fn.first) === "session").map((fn) => fn.name);
}

/** True when the file is a Next.js server-action file: a "use server" directive first in the file, or inside any function. */
export function isActionFile(source: string): boolean {
  // Look in the real source, not the stripped one: the directive IS a string. Comments before it are allowed.
  const withoutLeadingComments = source.replace(/^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*/, "");
  if (/^["']use server["']/.test(withoutLeadingComments)) return true;
  const code = source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
  return /(^|[;{}\n])\s*["']use server["']\s*;?/.test(code);
}
