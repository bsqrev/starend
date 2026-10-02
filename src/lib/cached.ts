// A tiny per-process cache for a cheap, repeatable check. No imports: this file is compiled into the plain-node test build.

/**
 * Wraps `load` so that within `ttlMs` every caller gets the same result, and callers that arrive while it is
 * running share that one call. A failure is never cached.
 */
export function cached<T>(load: () => Promise<T>, opts: { ttlMs: number; now?: () => number }): () => Promise<T> {
  const now = opts.now ?? Date.now;
  let value: { at: number; result: Promise<T> } | null = null;
  return () => {
    if (value && now() - value.at < opts.ttlMs) return value.result;
    const result = load();
    const entry = { at: now(), result };
    value = entry;
    result.catch(() => {
      if (value === entry) value = null;
    });
    return result;
  };
}
