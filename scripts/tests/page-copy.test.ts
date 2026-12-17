import assert from "node:assert/strict";
import { COPY, compactCopy, effectiveCopy, fillTokens, parseCopy, resolveCopy } from "../../src/lib/page-copy";
import { EMPTY_PREVIEW_INPUT, fieldErrorsFrom, previewInputSchema } from "../../src/lib/validation/preview";

const vars = { company: "Guy Muller Law", contact: "Guy Muller", domain: "guymullerlaw.com", turnaround: "three weeks" };

export const tests: Array<[string, () => void]> = [
  ["a lead with no edits reads the defaults, with its details filled in", () => {
    const copy = resolveCopy({}, vars);
    assert.equal(copy.heroEyebrow, "Prepared for Guy Muller · Guy Muller Law");
    assert.equal(copy.ctaTitle, "Want the real thing, Guy?");
    assert.equal(copy.offerTitle, "Finished properly in three weeks.");
    assert.equal(copy.findingsEyebrow, "What we audited on guymullerlaw.com");
  }],
  ["an edit replaces the default for that key only", () => {
    const copy = resolveCopy({ heroButton: "Talk to us" }, vars);
    assert.equal(copy.heroButton, "Talk to us");
    assert.equal(copy.ctaSticky, COPY.ctaSticky.text);
  }],
  ["clearing a required text goes back to the default; clearing a hideable one hides it", () => {
    const copy = resolveCopy({ heroButton: "", heroPitchTitle: "" }, vars);
    assert.equal(copy.heroButton, COPY.heroButton.text);
    assert.equal(copy.heroPitchTitle, "");
  }],
  ["saving keeps only what differs from the default", () => {
    const all = effectiveCopy({});
    assert.deepEqual(compactCopy(all), {});
    assert.deepEqual(compactCopy({ ...all, heroButton: "Talk to us", heroPitchBody1: "" , faqTitle: "" }), {
      heroButton: "Talk to us",
      heroPitchBody1: "",
    });
  }],
  ["the talk card has its defaults, and an edit to one talk key leaves the others alone", () => {
    const defaults = resolveCopy({}, vars);
    assert.equal(defaults.talkLabel, "Let's talk");
    assert.equal(defaults.talkName, "Khaled Farhad");
    assert.equal(defaults.talkRole, "Co-Founder, Brandsquare");
    assert.equal(defaults.talkBadge, "INTRO");
    assert.equal(defaults.talkHref, "#cta");
    const edited = resolveCopy({ talkName: "Jane Doe" }, vars);
    assert.equal(edited.talkName, "Jane Doe");
    assert.equal(edited.talkRole, defaults.talkRole);
    assert.equal(edited.talkLabel, defaults.talkLabel);
    assert.equal(edited.talkBadge, defaults.talkBadge);
    assert.equal(edited.talkHref, defaults.talkHref);
    assert.deepEqual(compactCopy(effectiveCopy({ talkName: "Jane Doe" })), { talkName: "Jane Doe" });
  }],
  ["unknown keys and non-text values are ignored when reading", () => {
    assert.deepEqual(parseCopy({ heroButton: "Hi", nope: "x" }), { heroButton: "Hi" });
    assert.deepEqual(parseCopy({ heroButton: 3 }), {});
    assert.deepEqual(parseCopy(null), {});
  }],
  ["unknown tokens are left as typed", () => {
    assert.equal(fillTokens("Hi {first}, {nope}", vars), "Hi Guy, {nope}");
  }],
  ["the lead form accepts a category, notes and the copy", () => {
    const valid = {
      ...EMPTY_PREVIEW_INPUT,
      company: "Guy Muller Law",
      contactName: "Guy Muller",
      slug: "guymullerlaw",
      currentUrl: "https://guymullerlaw.com/",
      rebuildUrl: "https://guymullerlaw.vercel.app/",
      categoryId: "cat_1",
      notes: "Met at the bar association dinner.",
    };
    assert.deepEqual(previewInputSchema.safeParse(valid).success, true);
    const tooLong = previewInputSchema.safeParse({ ...valid, copy: { heroButton: "x".repeat(1001) } });
    assert.equal(tooLong.success, false);
    if (!tooLong.success) assert.ok(fieldErrorsFrom(tooLong.error)["copy.heroButton"]);
  }],
];
