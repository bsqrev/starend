// Calls a server action from a form and turns a thrown error into a failed result, so the form stays on screen
// with everything the admin typed instead of being replaced by the error page. No imports: this file is compiled
// into the plain-node test build.

export const SERVER_UNREACHABLE = "Couldn’t reach the server. Nothing was lost on this page; try again in a moment.";

function isNextSignal(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK") || digest === "NEXT_NOT_FOUND");
}

export async function attempt<T extends { ok: boolean }>(action: () => Promise<T>): Promise<T | { ok: false; error: string; fieldErrors?: undefined }> {
  try {
    return await action();
  } catch (error) {
    if (isNextSignal(error)) throw error;
    return { ok: false, error: SERVER_UNREACHABLE };
  }
}
