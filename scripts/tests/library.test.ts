import assert from "node:assert/strict";
import { DEFAULT_LIBRARY } from "../../src/lib/library-defaults";
import { countSamples, libraryInputSchema, visibleLibrary } from "../../src/lib/validation/library";

export const tests: Array<[string, () => void]> = [
  ["the default library is valid", () => {
    const result = libraryInputSchema.safeParse(DEFAULT_LIBRARY);
    assert.equal(result.success, true, result.success ? "" : JSON.stringify(result.error.issues));
  }],
  ["every default entry is a sample, so none of it can reach a prospect", () => {
    const publicView = visibleLibrary(DEFAULT_LIBRARY, false);
    assert.equal(publicView.testimonials.length, 0);
    assert.equal(publicView.caseStudies.length, 0);
    assert.equal(publicView.pillars.length, 0);
    assert.equal(publicView.included.length, 0);
    assert.equal(publicView.process.length, 0);
    assert.equal(publicView.faqs.length, 0);
    assert.equal(publicView.guarantee.title, "");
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
    const lists =
      DEFAULT_LIBRARY.testimonials.length +
      DEFAULT_LIBRARY.caseStudies.length +
      DEFAULT_LIBRARY.pillars.length +
      DEFAULT_LIBRARY.included.length +
      DEFAULT_LIBRARY.process.length +
      DEFAULT_LIBRARY.faqs.length;
    assert.equal(countSamples(DEFAULT_LIBRARY), lists + 1);
  }],
  ["case study links must be http(s) or empty", () => {
    const bad = { ...DEFAULT_LIBRARY, caseStudies: [{ ...DEFAULT_LIBRARY.caseStudies[0], url: "javascript:alert(1)" }] };
    assert.equal(libraryInputSchema.safeParse(bad).success, false);
  }],
];
