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

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}
