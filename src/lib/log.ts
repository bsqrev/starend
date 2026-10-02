// Structured logging: one JSON object per line, which Vercel's log drains and search understand.
// No imports: this file is compiled into the plain-node test build.

export type LogLevel = "info" | "warn" | "error";

const SECRET_KEY = /pass(word)?|secret|token|authorization|cookie|api[-_]?key|session/i;
const MAX_STRING = 1000;

function clean(value: unknown, seen: WeakSet<object>, depth: number): unknown {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message.slice(0, MAX_STRING),
      stack: value.stack?.split("\n").slice(0, 5).join("\n"),
    };
  }
  if (typeof value === "string") return value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}...` : value;
  if (typeof value !== "object" || value === null) return value;
  if (seen.has(value)) return "[circular]";
  if (depth >= 4) return "[deep]";
  seen.add(value);
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => clean(item, seen, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    out[key] = SECRET_KEY.test(key) ? "[redacted]" : clean(inner, seen, depth + 1);
  }
  return out;
}

/** The line to print. Exported so the format is testable. */
export function formatLog(level: LogLevel, event: string, fields: Record<string, unknown> = {}, now = new Date()): string {
  const body = clean(fields, new WeakSet(), 0) as Record<string, unknown>;
  return JSON.stringify({ level, event, time: now.toISOString(), ...body });
}

function write(level: LogLevel, event: string, fields?: Record<string, unknown>) {
  const line = formatLog(level, event, fields);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const log = {
  info: (event: string, fields?: Record<string, unknown>) => write("info", event, fields),
  warn: (event: string, fields?: Record<string, unknown>) => write("warn", event, fields),
  error: (event: string, fields?: Record<string, unknown>) => write("error", event, fields),
};
