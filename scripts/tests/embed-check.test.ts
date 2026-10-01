import assert from "node:assert/strict";
import { frameableFromHeaders } from "../../src/lib/embed-check";

const ORIGIN = "https://trybsq.com";

export const tests: Array<[string, () => void]> = [
  ["no framing headers → frameable", () => {
    assert.equal(frameableFromHeaders(null, null, ORIGIN).frameable, true);
  }],
  ["X-Frame-Options SAMEORIGIN or DENY → blocked", () => {
    assert.equal(frameableFromHeaders("SAMEORIGIN", null, ORIGIN).frameable, false);
    assert.equal(frameableFromHeaders("DENY", null, ORIGIN).frameable, false);
  }],
  ["CSP without frame-ancestors doesn't block", () => {
    assert.equal(frameableFromHeaders(null, "default-src 'self'; img-src *", ORIGIN).frameable, true);
  }],
  ["frame-ancestors 'none' and 'self' → blocked", () => {
    assert.equal(frameableFromHeaders(null, "frame-ancestors 'none'", ORIGIN).frameable, false);
    assert.equal(frameableFromHeaders(null, "default-src *; frame-ancestors 'self'", ORIGIN).frameable, false);
  }],
  ["frame-ancestors * → frameable", () => {
    assert.equal(frameableFromHeaders(null, "frame-ancestors *", ORIGIN).frameable, true);
  }],
  ["frame-ancestors naming our host (exact or wildcard) → frameable", () => {
    assert.equal(frameableFromHeaders(null, "frame-ancestors https://trybsq.com", ORIGIN).frameable, true);
    assert.equal(frameableFromHeaders(null, "frame-ancestors *.trybsq.com", "https://app.trybsq.com").frameable, true);
  }],
  ["frame-ancestors naming another host → blocked", () => {
    assert.equal(frameableFromHeaders(null, "frame-ancestors https://example.com", ORIGIN).frameable, false);
  }],
  ["frame-ancestors overrides X-Frame-Options", () => {
    assert.equal(frameableFromHeaders("DENY", "frame-ancestors *", ORIGIN).frameable, true);
  }],
];
