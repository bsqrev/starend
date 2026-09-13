import leads from "@/data/leads.json";
import type { Lead } from "./types";

const all = leads as Lead[];

export function getLead(slug: string): Lead | undefined {
  return all.find((l) => l.slug === slug);
}

export function allLeads(): Lead[] {
  return all;
}
