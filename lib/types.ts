/** One side of the comparison. */
export type Side =
  /** Full-page screenshot in /public/shots, or any absolute image URL. */
  | { kind: "image"; src: string }
  /** Live site in an iframe. Only works if the site allows framing. */
  | { kind: "live"; url: string };

export type Finding = {
  /** Big number, e.g. "8.4s" or "0". */
  metric: string;
  /** What the number measures, e.g. "Load time on 4G". */
  label: string;
  /** One or two sentences. Be specific to their site. */
  detail: string;
};

export type Lead = {
  /**
   * URL segment: /preview/<slug>. Company name plus a random suffix
   * (`openssl rand -hex 4`) — the URL is the only thing keeping the page private.
   */
  slug: string;
  /** Optional hostname that serves this preview at its root, e.g. "acme-beforeafter.vercel.app". */
  host?: string;
  contact: string;
  company: string;
  /** Shown in the caption under the frame, e.g. "guymullerlaw.com". */
  domain: string;
  before: Side;
  after: Side;
  /** Supports inline <em> for the muted second clause. */
  headline: string;
  lede: string;
  findings: Finding[];
  turnaround: string;
  calLink: string;
};
