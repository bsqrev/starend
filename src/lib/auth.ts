import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { audit } from "./audit.server";
import { auditSignIn } from "./sign-in-audit";
import { log } from "./log";
import { prisma } from "./prisma";
import { authLimiterWho } from "./rate-limit";
import { overLimit } from "./rate-limit.server";

export const auth = betterAuth({
  // Required in every environment, including the Vercel build: better-auth
  // throws at construction in production when the secret is missing.
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // Admin-only portal. Accounts are created with `pnpm admin:create`.
    disableSignUp: true,
    minPasswordLength: 12,
  },
  user: {
    additionalFields: {
      // Set by `pnpm admin:create`, enforced by requireAdmin(). input: false keeps
      // it out of anything a client can send.
      mustChangePassword: { type: "boolean", defaultValue: false, input: false },
    },
  },
  // Serverless instances don't share memory, so the counters live in the database ("rateLimit" table), through
  // our own fail-open store (src/lib/rate-limit.server.ts): if the table is missing or the database hiccups,
  // sign-in still works instead of answering 500. Better Auth takes the client address from x-forwarded-for,
  // which Vercel sets itself.
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/change-password": { window: 60, max: 5 },
    },
    customStorage: {
      consume: async (key, rule) => {
        const result = await overLimit({ name: "auth", who: authLimiterWho(key), limit: rule.max, windowMs: rule.window * 1000 });
        return result.over ? { allowed: false, retryAfter: result.retryAfter } : { allowed: true, retryAfter: null };
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    session: {
      create: {
        // A session is created exactly when someone signs in, so this is the sign-in record.
        after: (session) =>
          auditSignIn(session, {
            findUser: (id) => prisma.user.findUnique({ where: { id }, select: { id: true, email: true } }),
            // The address is read from the request (full, as the host reports it); Better Auth's own copy on the session is shortened for IPv6.
            record: (user) => audit(user, "auth.signed_in"),
            onError: (error) => log.warn("audit.signin_lookup_failed", { error }),
          }),
      },
    },
    user: {
      create: {
        // Backstop under every path that could create a user through the auth
        // API. The admin script writes to the database directly and is unaffected.
        before: async () => {
          throw new APIError("FORBIDDEN", { message: "Admin accounts are created with `pnpm admin:create`." });
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
