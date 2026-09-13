import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/**
 * The real session check. Middleware only looks for the cookie; every admin
 * page and server action must call requireAdmin() before touching data.
 * cache() validates the session once per request no matter how many callers.
 */
export const getAdminSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** Signed in, even if the password is still a temporary one. Only the change-password flow uses this. */
export async function requireSession() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

/**
 * Signed in with a password the admin chose themselves. Accounts from
 * `pnpm admin:create` start with a temporary password, so they're sent to
 * /admin/change-password before they can see or change anything.
 */
export async function requireAdmin() {
  const session = await requireSession();
  if (session.user.mustChangePassword) redirect("/admin/change-password");
  return session;
}
