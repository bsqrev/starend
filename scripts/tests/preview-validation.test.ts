import assert from "node:assert/strict";
import { EMPTY_PREVIEW_INPUT, fieldErrorsFrom, previewInputSchema } from "../../src/lib/validation/preview";

const valid = {
  ...EMPTY_PREVIEW_INPUT,
  company: "Guy Muller Law",
  contactName: "Guy Muller",
  slug: "guymullerlaw",
  currentUrl: "https://guymullerlaw.com/",
  rebuildUrl: "https://guymullerlaw.vercel.app/",
};

function errorsFor(input: unknown) {
  const result = previewInputSchema.safeParse(input);
  return result.success ? {} : fieldErrorsFrom(result.error);
}

export const tests: Array<[string, () => void]> = [
  ["a minimal draft is valid", () => {
    assert.deepEqual(errorsFor(valid), {});
  }],
  ["URLs must be http(s)", () => {
    const errors = errorsFor({ ...valid, currentUrl: "guymullerlaw.com", rebuildUrl: "javascript:alert(1)" });
    assert.ok(errors.currentUrl);
    assert.ok(errors.rebuildUrl);
  }],
  ["slug must match the pattern", () => {
    assert.ok(errorsFor({ ...valid, slug: "Guy Muller" }).slug);
  }],
  ["screenshot mode needs a screenshot URL", () => {
    assert.ok(errorsFor({ ...valid, beforeKind: "IMAGE", beforeImageUrl: "" }).beforeImageUrl);
    assert.deepEqual(errorsFor({ ...valid, beforeKind: "IMAGE", beforeImageUrl: "https://cdn.example.com/shot.png" }), {});
  }],
  ["findings need all three parts and are capped at six", () => {
    const finding = { metric: "2.7s", label: "LCP on mobile", detail: "Measured with Lighthouse." };
    assert.ok(errorsFor({ ...valid, findings: [{ ...finding, detail: "" }] })["findings.0.detail"]);
    assert.ok(errorsFor({ ...valid, findings: Array(7).fill(finding) }).findings);
    assert.deepEqual(errorsFor({ ...valid, findings: Array(4).fill(finding) }), {});
  }],
];
