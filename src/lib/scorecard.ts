// Turns a scorecard row ("2.7s" vs "0.6s", lower is better) into bar widths and
// a delta. Only relative imports: compiled into the plain-node test build.

export type Better = "lower" | "higher";

export type ScoreRowView = {
  /** Bar widths, 0–100, relative to the larger of the two values. null when a value isn't numeric. */
  theirsPct: number | null;
  oursPct: number | null;
  /** e.g. "−78%" (lower is better) or "+46" (higher is better). Only set when ours wins. */
  delta: string | null;
  /** true when ours is better, false when theirs is, null when equal or not comparable. */
  oursWins: boolean | null;
};

/** The first number in a value: "2.7s" is 2.7, "1,240 KB" is 1240, "98/100" is 98. */
export function parseMetric(value: string): number | null {
  const match = value.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : null;
}

function trim(n: number): string {
  return String(Math.round(n * 10) / 10);
}

export function compareRow(theirs: string, ours: string, better: Better): ScoreRowView {
  const t = parseMetric(theirs);
  const o = parseMetric(ours);
  if (t === null || o === null) return { theirsPct: null, oursPct: null, delta: null, oursWins: null };

  const max = Math.max(Math.abs(t), Math.abs(o));
  const theirsPct = max === 0 ? 0 : (Math.abs(t) / max) * 100;
  const oursPct = max === 0 ? 0 : (Math.abs(o) / max) * 100;

  if (t === o) return { theirsPct, oursPct, delta: null, oursWins: null };
  const oursWins = better === "lower" ? o < t : o > t;
  if (!oursWins) return { theirsPct, oursPct, delta: null, oursWins };

  let delta: string | null;
  if (better === "lower") {
    delta = t > 0 ? `−${Math.round(((t - o) / t) * 100)}%` : null;
  } else {
    delta = `+${trim(o - t)}`;
  }
  return { theirsPct, oursPct, delta, oursWins };
}
