/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * SERVER ONLY. Asks the console what the chrome should show for this session:
 *
 *   GET <suiteOrigin>/api/suite/chrome
 *   Authorization: Bearer <session token>
 *
 * The session token is the one every Suite app already holds (the part of the
 * Better Auth cookie before the first dot, which is what sessions.token stores).
 * It is sent server to server only, never to the browser.
 *
 * One answer for every app, whatever that app's own database role may read. If
 * the console cannot be reached in time, or answers with anything unexpected,
 * this returns null and the chrome draws its plain state; the page still renders.
 */

import { isSuiteChromeData, type SuiteChromeData } from "./suite-apps";

export async function loadSuiteChrome({
  suiteOrigin,
  sessionToken,
  timeoutMs = 2500,
}: {
  suiteOrigin: string;
  sessionToken: string | null | undefined;
  timeoutMs?: number;
}): Promise<SuiteChromeData | null> {
  if (!sessionToken || !suiteOrigin) return null;
  try {
    const res = await fetch(`${suiteOrigin.replace(/\/$/, "")}/api/suite/chrome`, {
      headers: { Authorization: `Bearer ${sessionToken}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    return isSuiteChromeData(body) ? body : null;
  } catch {
    return null;
  }
}
