// The lead page's tabs. A plain module, so both the server page and the client form can read it
// (a server component can't use a value exported from a "use client" file).

export const LEAD_TABS = [
  { id: "lead", label: "Lead" },
  { id: "links", label: "Links" },
  { id: "content", label: "Content" },
  { id: "analytics", label: "Analytics" },
] as const;

export type TabId = (typeof LEAD_TABS)[number]["id"];
