import { expect, test } from "@playwright/test";
import pg from "pg";
import { APP_ORIGIN, uniqueClientIp } from "./helpers";

// Deploys apply the migration first, but a missed or failed one must not lock every admin out: the limiters fail open.
test("sign-in and tracking still work when the rate-limit table is unavailable", async ({ request }) => {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  await db.query(`alter table "rateLimit" rename to rate_limit_offline`);
  try {
    const headers = { "x-forwarded-for": uniqueClientIp(), origin: APP_ORIGIN };
    // Tracking first: signing in sets a session cookie, and a signed-in caller is not counted at all.
    const track = await request.post("/api/track", { headers, data: { slug: "no-such-lead-here" } });
    expect(track.status()).toBe(404); // reached the lookup, so the limiter neither blocked nor crashed it
    const signIn = await request.post("/api/auth/sign-in/email", {
      headers,
      data: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD },
    });
    expect(signIn.status()).toBe(200);
  } finally {
    await db.query(`alter table rate_limit_offline rename to "rateLimit"`);
    await db.end();
  }
});
