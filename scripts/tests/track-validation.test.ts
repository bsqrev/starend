import assert from "node:assert/strict";
import { MAX_EVENTS_PER_BEAT, mergeSectionMs, parseSectionMs, trackPayloadSchema } from "../../src/lib/validation/track";

const beat = {
  kind: "beat",
  visitId: "cm1a2b3c4d5e6f7g8h9",
  activeMs: 42_000,
  maxScroll: 63,
  section: "scorecard",
  sectionMs: { hero: 12_000, compare: 30_000 },
  events: [{ type: "cta", section: "cta", label: "Book 15 minutes", at: 1_760_000_000_000 }],
};

export const tests: Array<[string, () => void]> = [
  ["a start payload is valid", () => {
    const result = trackPayloadSchema.safeParse({ kind: "start", slug: "guymullerlaw", visitorId: "3f2a9c1e-4b7d-4e8f-9a0b-1c2d3e4f5a6b" });
    assert.equal(result.success, true);
  }],
  ["a start payload needs a well-formed visitor id", () => {
    assert.equal(trackPayloadSchema.safeParse({ kind: "start", slug: "guymullerlaw", visitorId: "<script>" }).success, false);
  }],
  ["a beat payload is valid", () => {
    assert.equal(trackPayloadSchema.safeParse(beat).success, true);
  }],
  ["beats reject unknown sections, event types and out-of-range scroll", () => {
    assert.equal(trackPayloadSchema.safeParse({ ...beat, section: "pricing" }).success, false);
    assert.equal(trackPayloadSchema.safeParse({ ...beat, sectionMs: { pricing: 1 } }).success, false);
    assert.equal(trackPayloadSchema.safeParse({ ...beat, events: [{ ...beat.events[0], type: "purchase" }] }).success, false);
    assert.equal(trackPayloadSchema.safeParse({ ...beat, maxScroll: 140 }).success, false);
  }],
  ["beats are capped at the event limit", () => {
    const events = Array(MAX_EVENTS_PER_BEAT + 1).fill(beat.events[0]);
    assert.equal(trackPayloadSchema.safeParse({ ...beat, events }).success, false);
  }],
  ["mergeSectionMs keeps the larger value and applies the cap", () => {
    assert.deepEqual(mergeSectionMs({ hero: 20_000, faq: 5_000 }, { hero: 12_000, compare: 900_000 }, 60_000), {
      hero: 20_000,
      faq: 5_000,
      compare: 60_000,
    });
  }],
  ["parseSectionMs falls back to empty on bad data", () => {
    assert.deepEqual(parseSectionMs({ hero: "a lot" }), {});
    assert.deepEqual(parseSectionMs({ hero: 1_000 }), { hero: 1_000 });
  }],
];
