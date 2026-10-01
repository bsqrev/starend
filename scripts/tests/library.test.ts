import assert from "node:assert/strict";
import { DEFAULT_LIBRARY } from "../../src/lib/library-defaults";
import { countSamples, FINDING_TOPICS, libraryInputSchema, visibleLibrary } from "../../src/lib/validation/library";

export const tests: Array<[string, () => void]> = [
  ["the default library is valid", () => {
    const result = libraryInputSchema.safeParse(DEFAULT_LIBRARY);
    assert.equal(result.success, true, result.success ? "" : JSON.stringify(result.error.issues));
  }],
  ["every default entry that can be shown is a sample, so none of it can reach a prospect", () => {
    const publicView = visibleLibrary(DEFAULT_LIBRARY, false);
    assert.equal(publicView.testimonials.length, 0);
    assert.equal(publicView.caseStudies.length, 0);
    assert.equal(publicView.pillars.length, 0);
    assert.equal(publicView.included.length, 0);
    assert.equal(publicView.process.length, 0);
    assert.equal(publicView.faqs.length, 0);
    assert.equal(publicView.guarantee.title, "");
    assert.equal(publicView.findings.length, 0);
  }],
  ["the findings catalogue is never shown on a page, even when its entries are real", () => {
    assert.ok(DEFAULT_LIBRARY.findings.length > 0);
    assert.equal(DEFAULT_LIBRARY.findings.every((finding) => !finding.sample), true);
    assert.equal(visibleLibrary(DEFAULT_LIBRARY, false).findings.length, 0);
  }],
  ["the default findings are the audit: filed under real topics, scored, and critical more than kind", () => {
    const { findings } = DEFAULT_LIBRARY;
    assert.equal(findings.every((finding) => FINDING_TOPICS.includes(finding.topic)), true);
    const against = findings.filter((finding) => finding.points < 0);
    const forThem = findings.filter((finding) => finding.points > 0);
    assert.ok(against.length > forThem.length, "more problems than strengths");
    assert.ok(Math.abs(against.reduce((sum, f) => sum + f.points, 0)) > forThem.reduce((sum, f) => sum + f.points, 0));
    assert.ok(forThem.every((finding) => finding.points <= 3), "praise is capped at 3");
  }],
  ["a library saved before findings existed doesn't validate as-is (parseLibrary adds the empty category)", () => {
    const { findings: _findings, ...old } = DEFAULT_LIBRARY;
    assert.equal(libraryInputSchema.safeParse(old).success, false);
    assert.equal(libraryInputSchema.safeParse({ ...old, findings: [] }).success, true);
  }],
  ["the admin view keeps samples", () => {
    assert.deepEqual(visibleLibrary(DEFAULT_LIBRARY, true), DEFAULT_LIBRARY);
  }],
  ["real entries show publicly next to hidden samples", () => {
    const library = {
      ...DEFAULT_LIBRARY,
      faqs: [...DEFAULT_LIBRARY.faqs, { question: "Real?", answer: "Yes.", sample: false }],
    };
    assert.deepEqual(visibleLibrary(library, false).faqs, [{ question: "Real?", answer: "Yes.", sample: false }]);
  }],
  ["countSamples counts entries and a sample guarantee", () => {
    const lists = DEFAULT_LIBRARY.pillars.length + DEFAULT_LIBRARY.included.length + DEFAULT_LIBRARY.process.length;
    // The default guarantee is empty, so it isn't counted; the real findings aren't samples.
    assert.equal(countSamples(DEFAULT_LIBRARY), lists);
    const withGuarantee = { ...DEFAULT_LIBRARY, guarantee: { title: "A promise", body: "Kept.", sample: true } };
    assert.equal(countSamples(withGuarantee), lists + 1);
  }],
  ["case study links must be http(s) or empty", () => {
    const study = { client: "A", industry: "", summary: "Real.", results: [], url: "", sample: false };
    assert.equal(libraryInputSchema.safeParse({ ...DEFAULT_LIBRARY, caseStudies: [study] }).success, true);
    const bad = { ...DEFAULT_LIBRARY, caseStudies: [{ ...study, url: "javascript:alert(1)" }] };
    assert.equal(libraryInputSchema.safeParse(bad).success, false);
  }],
];
