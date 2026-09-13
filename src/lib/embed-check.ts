// No imports: this file is compiled into the plain-node test build.
// The network half lives in embed-check.server.ts.

export type EmbedCheck = { frameable: boolean; note: string | null };

function hostMatches(source: string, embedderHost: string): boolean {
  const withoutScheme = source.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/.*$/, "");
  const [host] = withoutScheme.split(":");
  if (!host) return false;
  if (host.startsWith("*.")) return embedderHost.endsWith(host.slice(1));
  return host === embedderHost;
}

/**
 * Can a page on `embedderOrigin` show this response in an iframe?
 * CSP frame-ancestors takes precedence over X-Frame-Options when both are sent.
 */
export function frameableFromHeaders(
  xFrameOptions: string | null,
  contentSecurityPolicy: string | null,
  embedderOrigin: string,
): EmbedCheck {
  const directive = contentSecurityPolicy
    ?.split(";")
    .map((d) => d.trim())
    .find((d) => /^frame-ancestors(\s|$)/i.test(d));

  if (directive) {
    const sources = directive.split(/\s+/).slice(1).map((s) => s.toLowerCase());
    if (sources.includes("*")) return { frameable: true, note: null };
    const embedderHost = new URL(embedderOrigin).hostname;
    if (sources.some((s) => !s.startsWith("'") && hostMatches(s, embedderHost))) {
      return { frameable: true, note: null };
    }
    return { frameable: false, note: `Blocked by Content-Security-Policy: ${directive}` };
  }

  if (xFrameOptions) {
    return { frameable: false, note: `Blocked by X-Frame-Options: ${xFrameOptions}` };
  }

  return { frameable: true, note: null };
}
