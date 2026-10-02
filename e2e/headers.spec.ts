import { expect, test } from "@playwright/test";

for (const path of ["/admin/login", "/web/no-such-lead", "/api/health"]) {
  test(`${path} sends the baseline security headers`, async ({ request }) => {
    const res = await request.get(path);
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"]).toContain("camera=()");
    expect(h["permissions-policy"]).toContain("microphone=()");
  });
}

test("the portal can never be framed, the public page still frames other sites", async ({ request }) => {
  const admin = (await request.get("/admin/login")).headers();
  expect(admin["x-frame-options"]).toBe("DENY");
  const web = (await request.get("/web/no-such-lead")).headers();
  expect(web["content-security-policy"] ?? "").not.toContain("frame-src"); // our own page must be free to embed their site
  expect(web["x-robots-tag"]).toContain("noindex");
});
