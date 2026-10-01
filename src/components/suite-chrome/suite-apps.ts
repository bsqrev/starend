/**
 * Evacor shell · vendored from bsqagency/evacor-design-system (shell/).
 * Do not edit this copy: change the design system and release; the sync updates every app.
 *
 * The Evacor apps, in the order every apps menu shows them, and the data and
 * links the chrome is drawn from. Plain data and pure functions, so server
 * components, client components and tests can all import it.
 */

export type SuiteAppSlug =
  | "evacor"
  | "evasel"
  | "evatok"
  | "evapad"
  | "evacal"
  | "evabil"
  | "evacas"
  | "evaple"
  | "evalog"
  | "evadoc"
  | "evavet";

/**
 * `platform` is the second half of each product's full name, "<name> • Brandsquare <platform>":
 * the apps menu shows it in the tooltip. `monogram` is the two letters in the
 * product's 26px brand tile and in its apps-menu tile (Design System v2: the same
 * tile colour everywhere, only the letters change).
 */
export const SUITE_APPS: ReadonlyArray<{ slug: SuiteAppSlug; name: string; platform?: string; monogram: string }> = [
  { slug: "evacor", name: "Evacor", platform: "Business Platform", monogram: "EV" },
  { slug: "evasel", name: "Evasel", platform: "Sales Platform", monogram: "ES" },
  { slug: "evatok", name: "Evatok", platform: "Communication Platform", monogram: "ET" },
  { slug: "evapad", name: "Evapad", monogram: "EN" },
  { slug: "evacal", name: "Evacal", platform: "Calendar Platform", monogram: "EC" },
  { slug: "evabil", name: "Evabil", platform: "Billing Platform", monogram: "EB" },
  { slug: "evacas", name: "Evacas", platform: "Finance Platform", monogram: "EF" },
  { slug: "evaple", name: "Evaple", platform: "People Platform", monogram: "EP" },
  { slug: "evalog", name: "Evalog", platform: "Logging Platform", monogram: "EL" },
  { slug: "evadoc", name: "Evadoc", platform: "Document Platform", monogram: "ED" },
  { slug: "evavet", name: "Evavet", platform: "Hiring Platform", monogram: "EH" },
];

/** The two-letter monogram of an app. */
export function suiteAppMonogram(slug: SuiteAppSlug): string {
  return SUITE_APPS.find((a) => a.slug === slug)?.monogram ?? "EV";
}

/** "Evasel • Brandsquare Sales Platform", or the short name for a product without one. */
export function suiteAppFullName(app: { name: string; platform?: string }): string {
  return app.platform ? `${app.name} • Brandsquare ${app.platform}` : app.name;
}

export type SuiteRole = "OWNER" | "ADMIN" | "MEMBER";
export type SuiteTier = "FREE" | "STANDARD" | "PRO";

export interface SuiteWorkspace {
  id: string;
  name: string;
  /** Data URL or null (evacor_workspaces.logo). */
  logo: string | null;
  role: SuiteRole;
}

/**
 * Everything the chrome shows about who is looking and where. Served by the
 * console at GET /api/suite/chrome for the session, so every app shows the same
 * answer, whatever its own database role may read.
 */
export interface SuiteChromeData {
  user: { name: string; email: string; image: string | null };
  workspace: SuiteWorkspace & { tier: SuiteTier | null };
  workspaces: SuiteWorkspace[];
}

/** Where this copy of the chrome is running, and where its links lead. */
export interface SuiteChromeLinks {
  /** The console origin, e.g. https://evacor.app. Empty string inside the console itself. */
  suiteOrigin: string;
  /**
   * The app this chrome is drawn in: its tile in the apps menu leads to
   * `appHome`. A slug outside SUITE_APPS is accepted: it has no tile of its
   * own, and the menu still links every Evacor app.
   */
  app: SuiteAppSlug | (string & {});
  /** This app's own home, for its tile in the apps menu. */
  appHome: string;
}

export const ROLE_LABEL: Record<SuiteRole, string> = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" };
export const TIER_LABEL: Record<SuiteTier, string> = { FREE: "Free", STANDARD: "Standard", PRO: "Pro" };

/** Every link the chrome draws, in one place, so no app can point one somewhere else. */
export const suiteHref = {
  appTile(links: SuiteChromeLinks, slug: SuiteAppSlug): string {
    if (slug === links.app) return links.appHome;
    if (slug === "evacor") return `${links.suiteOrigin}/home`;
    return `${links.suiteOrigin}/launch?app=${slug}`;
  },
  profile(links: SuiteChromeLinks): string {
    return `${links.suiteOrigin}/me/profile`;
  },
  /**
   * The workspace card's and the profile menu's Settings: the workspace's settings
   * for an Owner or Admin, the person's own profile for a Member (who has no
   * workspace settings to open). An app may pass its own settings page instead.
   */
  settings(links: SuiteChromeLinks, role?: SuiteRole | null): string {
    return role === "OWNER" || role === "ADMIN" ? `${links.suiteOrigin}/w/settings` : `${links.suiteOrigin}/me/profile`;
  },
  createWorkspace(links: SuiteChromeLinks): string {
    return `${links.suiteOrigin}/w/new?app=${links.app}`;
  },
  /** `next` is the current path and query in this app, where the switch returns. */
  switchWorkspace(links: SuiteChromeLinks, workspaceId: string, next: string): string {
    const q = new URLSearchParams({ workspace: workspaceId, app: links.app, next });
    return `${links.suiteOrigin}/w/switch?${q.toString()}`;
  },
};

/** A shape check for data that crossed the network. Anything else is treated as no data. */
export function isSuiteChromeData(value: unknown): value is SuiteChromeData {
  const v = value as SuiteChromeData | null;
  const ws = (w: SuiteWorkspace | undefined) =>
    !!w &&
    typeof w.id === "string" &&
    typeof w.name === "string" &&
    ["OWNER", "ADMIN", "MEMBER"].includes(w.role) &&
    (w.logo === null || typeof w.logo === "string");
  return (
    !!v &&
    !!v.user &&
    typeof v.user.email === "string" &&
    typeof v.user.name === "string" &&
    (v.user.image === null || typeof v.user.image === "string") &&
    ws(v.workspace) &&
    (v.workspace.tier === null || ["FREE", "STANDARD", "PRO"].includes(v.workspace.tier)) &&
    Array.isArray(v.workspaces) &&
    v.workspaces.every((w) => ws(w))
  );
}
