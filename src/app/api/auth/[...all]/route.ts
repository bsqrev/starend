import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const handler = toNextJsHandler(auth);

export async function GET(req: Request) {
  return handler.GET(req);
}

export async function POST(req: Request) {
  // A readable refusal. The databaseHooks backstop in lib/auth.ts is what
  // guarantees no account is written, but it surfaces as a bare 500.
  if (new URL(req.url).pathname.endsWith("/sign-up/email")) {
    return NextResponse.json(
      { message: "Sign-up is closed. Admin accounts are created by an admin.", code: "SIGNUP_CLOSED" },
      { status: 403 },
    );
  }
  return handler.POST(req);
}
