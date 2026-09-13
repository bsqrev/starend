/**
 * Creates an admin account, or resets the password of an existing one.
 * Sign-up is disabled in the app, so this is the only way to add a login.
 *
 *   pnpm admin:create <email> [full name]
 *
 * The password is temporary: a random one is printed once (or ADMIN_PASSWORD is
 * used), and the admin must choose their own at first sign-in. Running it for an
 * existing admin issues a new temporary password, signs them out everywhere and
 * asks them to choose a password again.
 *
 * Run it in your own terminal and pass the password on privately — not in a
 * shared chat.
 */
import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import pg from "pg";

const [emailArg, ...nameParts] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage: pnpm admin:create <email> [full name]");
  process.exit(1);
}
const name = nameParts.join(" ").trim() || email.split("@")[0];
const password = process.env.ADMIN_PASSWORD || randomBytes(18).toString("base64url");
if (password.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters.");
  process.exit(1);
}

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Set DATABASE_URL (or DIRECT_URL) in .env first.");
  process.exit(1);
}

const db = new pg.Client({ connectionString });
await db.connect();

let created = false;
try {
  await db.query("begin");
  const hash = await hashPassword(password);

  const existing = await db.query(`select id from "user" where email = $1`, [email]);
  let userId = existing.rows[0]?.id;
  if (!userId) {
    userId = randomUUID();
    created = true;
    await db.query(
      `insert into "user" (id, name, email, "emailVerified", "mustChangePassword", "createdAt", "updatedAt") values ($1, $2, $3, true, true, now(), now())`,
      [userId, name, email],
    );
  } else {
    await db.query(`update "user" set "mustChangePassword" = true, "updatedAt" = now() where id = $1`, [userId]);
  }

  const updated = await db.query(
    `update account set password = $1, "updatedAt" = now() where "userId" = $2 and "providerId" = 'credential'`,
    [hash, userId],
  );
  if (updated.rowCount === 0) {
    await db.query(
      `insert into account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt") values ($1, $2, 'credential', $2, $3, now(), now())`,
      [randomUUID(), userId, hash],
    );
  }

  if (!created) await db.query(`delete from session where "userId" = $1`, [userId]);
  await db.query("commit");
} catch (error) {
  await db.query("rollback");
  throw error;
} finally {
  await db.end();
}

console.log(created ? `Created admin ${email}` : `Reset password for ${email} and signed them out everywhere`);
if (!process.env.ADMIN_PASSWORD) {
  console.log(`Temporary password (shown once): ${password}`);
}
console.log("They'll be asked to choose their own password when they sign in.");
