// No imports: this file is compiled into the plain-node test build.

/**
 * Headlines are typed by admins and rendered as HTML so the second clause can
 * be muted with <em>. Escape everything, then restore bare <em> / </em> only —
 * no attributes, no other tags.
 */
export function renderHeadline(input: string): string {
  const escaped = input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  return escaped.replace(/&lt;(\/?)em&gt;/g, "<$1em>");
}
