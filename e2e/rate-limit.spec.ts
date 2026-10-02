import { expect, test } from "@playwright/test";
import pg from "pg";

// Each test uses its own pretend client address (the host sets x-forwarded-for in production), so runs don't share a window.
const fakeIp = () => `203.0.113.${Math.floor(Math.random() * 250) + 1}`;

test("starting visits is limited per client address", async ({ request }) => {
  const headers = { "x-forwarded-for": fakeIp(), "content-type": "application/json" };
  const statuses: number[] = [];
  for (let i = 0; i < 80; i++) {
    const res = await request.post("/api/track", { headers, data: { slug: "no-such-lead-here" } });
    statuses.push(res.status());
    if (res.status() === 429) {
      expect(Number(res.headers()["retry-after"])).toBeGreaterThan(0);
      break;
    }
  }
  expect(statuses).toContain(429);
  expect(statuses.indexOf(429)).toBeGreaterThanOrEqual(30); // normal use is never throttled early
});

test("another client address is not affected", async ({ request }) => {
  const res = await request.post("/api/track", { headers: { "x-forwarded-for": fakeIp() }, data: { slug: "no-such-lead-here" } });
  expect(res.status()).toBe(404);
});

test("password guessing on sign-in is throttled per client address", async ({ request }) => {
  const headers = { "x-forwarded-for": fakeIp(), origin: "http://localhost:3100" };
  const statuses: number[] = [];
  for (let i = 0; i < 12; i++) {
    const res = await request.post("/api/auth/sign-in/email", {
      headers,
      data: { email: process.env.E2E_ADMIN_EMAIL, password: `wrong-password-${i}-xxxx` },
    });
    statuses.push(res.status());
  }
  expect(statuses.slice(0, 3)).toEqual([401, 401, 401]);
  expect(statuses).toContain(429);
});

test("the right password from another address still signs in", async ({ request }) => {
  const res = await request.post("/api/auth/sign-in/email", {
    headers: { "x-forwarded-for": fakeIp(), origin: "http://localhost:3100" },
    data: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD },
  });
  expect(res.status()).toBe(200);
});

test("tracking calls are counted per client address, never per caller-chosen visit id", async ({ request }) => {
  const headers = { "x-forwarded-for": fakeIp(), "content-type": "application/json" };
  const ids = Array.from({ length: 6 }, (_, i) => `flood${Date.now()}x${i}abcdef`);
  for (const viewId of ids) {
    await request.post("/api/track/ping", { headers, data: { viewId, activeMs: 1, maxScrollPct: 1 } });
    await request.post("/api/track/events", { headers, data: { viewId, events: [] } });
  }
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    const rows = await db.query(`select key from "rateLimit" where key like $1`, [`%${ids[0]}%`]);
    expect(rows.rows, "no counter row is created per visit id").toEqual([]);
  } finally {
    await db.end();
  }
});
