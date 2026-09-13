import { NextResponse, type NextRequest } from "next/server";

/**
 * Fast cookie-presence check that sends signed-out browsers to the login page.
 * It is NOT authorization: the session is validated cryptographically in each
 * admin page and server action via requireAdmin() (src/lib/auth-guard.ts).
 *
 * Both cookie names, because Better Auth prefixes the cookie on https:
 *   __Secure-better-auth.session_token   production
 *   better-auth.session_token            local http
 */
const SESSION_COOKIES = ["__Secure-better-auth.session_token", "better-auth.session_token"];

export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/admin/login") return NextResponse.next();

  if (!SESSION_COOKIES.some((name) => req.cookies.has(name))) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
