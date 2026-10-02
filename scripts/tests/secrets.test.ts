import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Fails when a tracked file looks like it holds a real secret. Runs from the repository root (pnpm test),
// and in CI, where the checkout is the commit being tested.

const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean)
  .filter((f) => !/(^|\/)pnpm-lock\.yaml$|\.(png|jpe?g|gif|ico|woff2?|pdf|svg)$/i.test(f));

const PATTERNS: Array<[string, RegExp]> = [
  ["private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["Stripe live key", /sk_live_[A-Za-z0-9]{10,}/],
  ["Anthropic or OpenAI key", /\bsk-(ant-)?[A-Za-z0-9_-]{24,}/],
  ["AWS access key id", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{30,}/],
  ["Slack token", /\bxox[baprs]-[A-Za-z0-9-]{10,}/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["JWT", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  // A database URL with a password and a host that is not this machine or a documentation placeholder.
  ["database URL with credentials", /postgres(?:ql)?:\/\/[^:/\s"'`]+:[^@\s"'`]{4,}@(?!localhost|127\.0\.0\.1|HOST|host|<|\$|\{)[^\s"'`/]+/],
];

export const tests: Array<[string, () => void]> = [
  ["no tracked file contains a recognisable secret", () => {
    const hits: string[] = [];
    for (const file of tracked) {
      let text: string;
      try {
        text = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      for (const [name, pattern] of PATTERNS) if (pattern.test(text)) hits.push(`${file}: ${name}`);
      // A non-empty secret assigned in a tracked file (CI placeholders say so in their value).
      for (const match of text.matchAll(/(BETTER_AUTH_SECRET|CRON_SECRET|IPINFO_TOKEN)\s*[:=]\s*["']?([^\s"'#]{8,})/g)) {
        if (!/placeholder|example|changeme|your-/i.test(match[2]!)) hits.push(`${file}: ${match[1]} has a value`);
      }
    }
    assert.deepEqual(hits, []);
  }],
  ["only .env.example is tracked among env files", () => {
    assert.deepEqual(tracked.filter((f) => /(^|\/)\.env(\.|$)/.test(f)), [".env.example"]);
  }],
];
