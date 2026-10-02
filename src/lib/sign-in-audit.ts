// The sign-in record, written when a session is created. No imports: this file is compiled into the plain-node test build.
//
// Signing in must never fail because the record could not be written (a missing table, a dropped connection), so
// everything here, including the user lookup, is inside the handler and any failure is swallowed.

type Deps = {
  findUser: (id: string) => Promise<{ id: string; email: string } | null>;
  record: (user: { id: string; email: string }, ipAddress: string | null) => Promise<void>;
  /** Told about a failed lookup (a failed record logs itself). Must not throw. */
  onError?: (error: unknown) => void;
};

export async function auditSignIn(session: { userId: string; ipAddress?: string | null }, deps: Deps): Promise<void> {
  try {
    const user = await deps.findUser(session.userId);
    if (user) await deps.record(user, session.ipAddress ?? null);
  } catch (error) {
    // A failed lookup must not fail the sign-in, but it must not vanish either.
    try {
      deps.onError?.(error);
    } catch {
      // the hook is best effort too
    }
  }
}
