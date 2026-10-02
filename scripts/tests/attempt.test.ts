import assert from "node:assert/strict";
import { SERVER_UNREACHABLE, attempt } from "../../src/lib/attempt";

export const tests: Array<[string, () => Promise<void>]> = [
  ["a result passes straight through", async () => {
    assert.deepEqual(await attempt(async () => ({ ok: true as const, id: "a" })), { ok: true, id: "a" });
    assert.deepEqual(await attempt(async () => ({ ok: false as const, error: "Nope" })), { ok: false, error: "Nope" });
  }],
  ["a thrown error becomes a failed result with a message the admin can act on", async () => {
    const out = await attempt(async () => {
      throw new Error("connect ETIMEDOUT 10.0.0.1:5432");
    });
    assert.deepEqual(out, { ok: false, error: SERVER_UNREACHABLE });
    assert.ok(!SERVER_UNREACHABLE.includes("ETIMEDOUT"), "internals are not shown");
    // The request may have been processed and only the answer lost, so the message must not promise it was not.
    assert.match(SERVER_UNREACHABLE, /can.t be sure|not sure|can.t tell/i);
    assert.doesNotMatch(SERVER_UNREACHABLE, /nothing was lost|nothing was saved|wasn.t saved/i);
  }],
  ["Next's own redirect and not-found signals are not swallowed", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/admin/login;307;" });
    await assert.rejects(attempt(async () => { throw redirect; }), /NEXT_REDIRECT/);
    const notFound = Object.assign(new Error("NEXT_NOT_FOUND"), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
    await assert.rejects(attempt(async () => { throw notFound; }), /NEXT_NOT_FOUND/);
  }],
];
