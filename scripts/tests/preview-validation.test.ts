import assert from "node:assert/strict";
import { EMPTY_PREVIEW_INPUT, fieldErrorsFrom, parseColors, previewInputSchema } from "../../src/lib/validation/preview";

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
  ["findings need all three parts and are capped at thirty", () => {
    const finding = { metric: "2.7s", label: "LCP on mobile", detail: "Measured with Lighthouse.", points: -3 };
    assert.ok(errorsFor({ ...valid, findings: [{ ...finding, detail: "" }] })["findings.0.detail"]);
    assert.ok(errorsFor({ ...valid, findings: Array(31).fill(finding) }).findings);
    assert.deepEqual(errorsFor({ ...valid, findings: Array(4).fill(finding) }), {});
  }],
  ["finding points are whole numbers from -7 to 7", () => {
    const finding = { metric: "1 of 43", label: "Pages with a form", detail: "Only the contact page.", points: -6 };
    assert.deepEqual(errorsFor({ ...valid, findings: [{ ...finding, points: 3 }, { ...finding, points: 0 }] }), {});
    assert.ok(errorsFor({ ...valid, findings: [{ ...finding, points: 8 }] })["findings.0.points"]);
    assert.ok(errorsFor({ ...valid, findings: [{ ...finding, points: -8 }] })["findings.0.points"]);
    assert.ok(errorsFor({ ...valid, findings: [{ ...finding, points: 2.5 }] })["findings.0.points"]);
  }],
  ["a scorecard needs a measurement note", () => {
    const row = { label: "Largest content on a phone", theirs: "2.7s", ours: "0.8s", better: "lower" };
    assert.ok(errorsFor({ ...valid, scorecard: [row] }).scorecardNote);
    assert.deepEqual(errorsFor({ ...valid, scorecard: [row], scorecardNote: "PageSpeed Insights, mobile, 14 Sep 2026" }), {});
    assert.ok(errorsFor({ ...valid, scorecard: [{ ...row, better: "sideways" }], scorecardNote: "x" })["scorecard.0.better"]);
  }],
  ["brand colours must be hex", () => {
    assert.deepEqual(parseColors("#1F2937, #b58a13"), ["#1f2937", "#b58a13"]);
    assert.deepEqual(parseColors(""), []);
    assert.equal(parseColors("#fff, red"), null);
    assert.ok(errorsFor({ ...valid, brand: { ...valid.brand, ourColors: "navy" } })["brand.ourColors"]);
  }],
];
