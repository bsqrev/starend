/**
 * suite-colors v3 · vendored from bsqagency/evacor-design-system (colors/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * SERVER ONLY. Asks the console for the nine indicator slots of the session's
 * active workspace (fixed design-system colours, the workspace's own labels):
 *
 *   GET <suiteOrigin>/api/suite/indicators
 *   Authorization: Bearer <session token>
 *
 * Same door, same credential and same failure rule as load-suite-chrome.ts: the
 * session token stays server to server, and if the console cannot be reached in
 * time or answers with anything unexpected this returns the DEFAULTS, not null.
 * A tag must always have a colour to draw, and the defaults are a right answer
 * for a workspace that never changed any.
 *
 * Use it once per request, near the top of the tree:
 *
 *   const indicators = await loadIndicators({ suiteOrigin, sessionToken });
 *   <IndicatorsProvider indicators={indicators}> … <span className="ev-tag" data-indicator={i.slot}>
 */

import { isIndicatorList, resolveIndicators, type Indicator } from "./color-system";

export async function loadIndicators({
  suiteOrigin,
  sessionToken,
  timeoutMs = 2500,
}: {
  suiteOrigin: string;
  sessionToken: string | null | undefined;
  timeoutMs?: number;
}): Promise<Indicator[]> {
  const defaults = resolveIndicators([]);
  if (!sessionToken || !suiteOrigin) return defaults;
  try {
    const res = await fetch(`${suiteOrigin.replace(/\/$/, "")}/api/suite/indicators`, {
      headers: { Authorization: `Bearer ${sessionToken}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return defaults;
    const body: unknown = await res.json();
    const list = (body as { indicators?: unknown } | null)?.indicators;
    // Only the labels are taken from the answer: a console still on v2 would send
    // its retired palette, and the colours are fixed per slot here in any case.
    return isIndicatorList(list)
      ? resolveIndicators(list.map((i) => ({ slot: i.slot, customHex: null, customLabel: i.custom ? i.label : null })))
      : defaults;
  } catch {
    return defaults;
  }
}
