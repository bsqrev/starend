import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { audit } from "./audit.server";
import { prisma } from "./prisma";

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
  // Serverless instances don't share memory, so the counters live in the database ("rateLimit" table).
  // Better Auth takes the client address from x-forwarded-for, which Vercel sets itself.
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/change-password": { window: 60, max: 5 },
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
        after: async (session) => {
          const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true, email: true } });
          if (user) await audit(user, "auth.signed_in", {}, session.ipAddress ?? null);
        },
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
