// Guards for anything that writes test data. No imports: this file is compiled into the plain-node test build.

export function isLocalDatabaseUrl(url: string): boolean {
  try {
    return ["localhost", "127.0.0.1", "[::1]", "::1"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * The browser tests create an admin and run the retention job, so every connection string the app or its
 * scripts could pick must point at this machine. scripts/create-admin.mjs prefers DIRECT_URL over DATABASE_URL,
 * so checking only DATABASE_URL is not enough.
 */
export function assertLocalDatabases(env: Record<string, string | undefined>) {
  for (const name of ["DATABASE_URL", "DIRECT_URL"] as const) {
    const value = env[name];
    if (name === "DATABASE_URL" && !value) throw new Error("DATABASE_URL is not set.");
    if (value && !isLocalDatabaseUrl(value)) throw new Error(`The browser tests refuse to run: ${name} is not a local database.`);
  }
}
