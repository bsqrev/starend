// Connection pool settings. No imports: this file is compiled into the plain-node test build.

function poolSize(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 20 ? parsed : 2;
}

/**
 * Every wait is bounded so a slow database turns into an error the error boundary and the log can
 * show, not a request that hangs until the platform kills it. `query_timeout` is enforced by the client
 * (a server-side statement_timeout is a startup parameter that Supabase's transaction pooler rejects).
 */
export function poolConfig(env: Record<string, string | undefined>) {
  return {
    connectionString: env.DATABASE_URL,
    max: poolSize(env.DATABASE_POOL_MAX),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    query_timeout: 20_000,
  };
}
