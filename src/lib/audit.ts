// What the audit trail can say. No imports: this file is compiled into the plain-node test build.

export const AUDIT_ACTIONS = {
  "lead.created": "Lead created",
  "lead.updated": "Lead edited",
  "lead.published": "Lead published",
  "lead.unpublished": "Lead unpublished",
  "lead.deleted": "Lead deleted",
  "lead.embed_rechecked": "Embedding re-checked",
  "category.created": "Category created",
  "category.renamed": "Category renamed",
  "category.deleted": "Category deleted",
  "library.saved": "Library saved",
  "admin.password_reset": "Admin password reset",
  "auth.password_changed": "Password changed",
  "auth.signed_in": "Signed in",
  "auth.signed_out": "Signed out",
} as const;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export function auditLabel(action: string): string {
  return (AUDIT_ACTIONS as Record<string, string>)[action] ?? action;
}

/** A note is a short label for the row, never page content: one line, capped. */
export function auditSummary(value: string | null | undefined): string | null {
  const text = value?.replace(/\s+/g, " ").trim().slice(0, 160);
  return text ? text : null;
}
