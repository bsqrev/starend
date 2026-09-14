import assert from "node:assert/strict";
import {
  deviceFromUserAgent,
  eventInputSchema,
  formatDuration,
  formatShare,
  heatOf,
  mergeSectionMs,
  parseRange,
  parseSectionMs,
  pingInputSchema,
  rangeStart,
  snippetClickSchema,
  startInputSchema,
  summarizeVisit,
  topClicks,
  type LeadTotals,
} from "../../src/lib/analytics";

const VIEW = "cmabc123def456ghi789";

const click = {
  source: "bsq-preview",
  type: "click",
  x: 640.4,
  y: 1210,
  docWidth: 1440,
  docHeight: 6200,
  viewportWidth: 1440,
  path: "/",
  tag: "a",
  label: "  Get a free review  ",
  href: "/contact",
};

export const tests: Array<[string, () => void]> = [
  ["detects phones, tablets and desktops", () => {
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148"), "phone");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36"), "phone");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "tablet");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (Linux; Android 14; SM-X710) Safari/537.36"), "tablet");
    assert.equal(deviceFromUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140"), "desktop");
    assert.equal(deviceFromUserAgent(null), "desktop");
  }],
  ["accepts a snippet click, rounding positions and trimming labels", () => {
    const parsed = snippetClickSchema.parse(click);
    assert.equal(parsed.x, 640);
    assert.equal(parsed.label, "Get a free review");
  }],
  ["drops unknown fields from snippet messages (e.g. anything typed)", () => {
    const parsed = snippetClickSchema.parse({ ...click, value: "my secret" }) as Record<string, unknown>;
    assert.equal("value" in parsed, false);
  }],
  ["rejects messages that aren't from the snippet", () => {
    assert.equal(snippetClickSchema.safeParse({ ...click, source: "someone-else" }).success, false);
    assert.equal(snippetClickSchema.safeParse({ ...click, docWidth: 0 }).success, false);
  }],
  ["truncates very long labels instead of rejecting the click", () => {
    const parsed = snippetClickSchema.parse({ ...click, label: "x".repeat(500) });
    assert.equal(parsed.label?.length, 80);
  }],
  ["validates each event type's shape", () => {
    assert.ok(eventInputSchema.safeParse({ viewId: VIEW, type: "CTA_CLICK", data: { href: "https://cal.com/brandsquare/15min" } }).success);
    assert.ok(eventInputSchema.safeParse({ viewId: VIEW, type: "SITE_INTERACTION", side: "BEFORE", data: { split: 42.6, mode: "desktop" } }).success);
    assert.ok(eventInputSchema.safeParse({ viewId: VIEW, type: "DIVIDER_MOVE", data: { split: 80 } }).success);
    assert.ok(eventInputSchema.safeParse({ viewId: VIEW, type: "VIEWPORT_SWITCH", data: { mode: "phone" } }).success);
    const { source: _source, type: _type, ...clickData } = click;
    assert.ok(eventInputSchema.safeParse({ viewId: VIEW, type: "SITE_CLICK", side: "AFTER", data: { ...clickData, mode: "desktop" } }).success);
  }],
  ["rejects bad events", () => {
    assert.equal(eventInputSchema.safeParse({ viewId: VIEW, type: "PAGE_HACK", data: {} }).success, false, "unknown type");
    assert.equal(eventInputSchema.safeParse({ viewId: "../../etc", type: "DIVIDER_MOVE", data: { split: 50 } }).success, false, "bad id");
    assert.equal(eventInputSchema.safeParse({ viewId: VIEW, type: "DIVIDER_MOVE", data: { split: 150 } }).success, false, "split > 100");
    assert.equal(eventInputSchema.safeParse({ viewId: VIEW, type: "SITE_INTERACTION", side: "LEFT", data: { split: 50, mode: "desktop" } }).success, false, "bad side");
    const { source: _source, type: _type, ...clickData } = click;
    assert.equal(eventInputSchema.safeParse({ viewId: VIEW, type: "SITE_CLICK", side: "BEFORE", data: { ...clickData, mode: "desktop" } }).success, false, "clicks only come from our rebuild");
  }],
  ["validates pings", () => {
    assert.deepEqual(pingInputSchema.parse({ viewId: VIEW, activeMs: 15_000.7, maxScrollPct: 63.2 }), { viewId: VIEW, activeMs: 15_001, maxScrollPct: 63 });
    assert.equal(pingInputSchema.safeParse({ viewId: VIEW, activeMs: -1, maxScrollPct: 10 }).success, false);
  }],
  ["parses ranges, defaulting to 30 days", () => {
    assert.equal(parseRange("7d"), "7d");
    assert.equal(parseRange("all"), "all");
    assert.equal(parseRange("1y"), "30d");
    assert.equal(parseRange(undefined), "30d");
    const now = new Date("2026-09-14T00:00:00Z");
    assert.equal(rangeStart("7d", now)?.toISOString(), "2026-09-07T00:00:00.000Z");
    assert.equal(rangeStart("all", now), null);
  }],
  ["summarizes what a visit did", () => {
    const summary = summarizeVisit([
      { type: "SITE_INTERACTION", side: "BEFORE" },
      { type: "SITE_CLICK", side: "AFTER" },
      { type: "SITE_CLICK", side: "AFTER" },
      { type: "DIVIDER_MOVE" },
      { type: "CTA_CLICK" },
    ]);
    assert.deepEqual(summary, {
      clickedCta: true,
      rebuildClicks: 2,
      triedTheirSite: true,
      triedOurSite: true,
      dividerMoves: 1,
      viewedOnPhoneMode: false,
      openedFullPreview: false,
    });
    assert.equal(summarizeVisit([{ type: "FULL_PREVIEW_OPEN" }]).openedFullPreview, true);
    assert.equal(summarizeVisit([]).clickedCta, false);
  }],
  ["ranks the most-clicked elements", () => {
    const ranked = topClicks([
      { label: "Get a free review", tag: "button", href: null, path: "/" },
      { label: "Call Guy", tag: "a", href: "tel:+12104600569", path: "/" },
      { label: "Get a free review", tag: "button", href: null, path: "/" },
      { label: null, tag: "div", href: null, path: "/" },
    ]);
    assert.deepEqual(
      ranked.map((c) => [c.label, c.count]),
      [["Get a free review", 2], ["<div>", 1], ["Call Guy", 1]],
    );
  }],
  ["formats durations and shares", () => {
    assert.equal(formatDuration(0), "-");
    assert.equal(formatDuration(42_000), "42s");
    assert.equal(formatDuration(312_000), "5m 12s");
    assert.equal(formatDuration(4_000_000), "1h 6m");
    assert.equal(formatShare(1, 4), "25%");
    assert.equal(formatShare(0, 0), "-");
  }],
  ["accepts section views and FAQ opens, and only known sections", () => {
    assert.ok(eventInputSchema.safeParse({ viewId: VIEW, type: "SECTION_VIEW", data: { section: "scorecard" } }).success);
    assert.ok(eventInputSchema.safeParse({ viewId: VIEW, type: "FULL_PREVIEW_OPEN", data: {} }).success);
    assert.equal(eventInputSchema.safeParse({ viewId: VIEW, type: "SECTION_VIEW", data: { section: "pricing" } }).success, false);
    const faq = eventInputSchema.parse({ viewId: VIEW, type: "FAQ_OPEN", data: { question: "  Do we have to change hosts?  " } });
    assert.deepEqual(faq.data, { question: "Do we have to change hosts?" });
  }],
  ["pings can carry the current section and time per section", () => {
    const parsed = pingInputSchema.parse({ viewId: VIEW, activeMs: 30_000, maxScrollPct: 40, section: "compare", sectionMs: { hero: 12_000.4, compare: 18_000 } });
    assert.equal(parsed.section, "compare");
    assert.deepEqual(parsed.sectionMs, { hero: 12_000, compare: 18_000 });
    assert.equal(pingInputSchema.safeParse({ viewId: VIEW, activeMs: 1, maxScrollPct: 1, sectionMs: { pricing: 5 } }).success, false);
  }],
  ["merging section time keeps the larger value and applies the cap", () => {
    assert.deepEqual(mergeSectionMs({ hero: 20_000, faq: 5_000 }, { hero: 12_000, compare: 900_000 }, 60_000), {
      hero: 20_000,
      faq: 5_000,
      compare: 60_000,
    });
    assert.deepEqual(parseSectionMs({ hero: "a lot" }), {});
  }],
  ["a malformed visitor id is dropped, not rejected", () => {
    assert.deepEqual(startInputSchema.parse({ slug: "guymullerlaw", visitorId: "<script>" }), { slug: "guymullerlaw", visitorId: undefined });
    assert.equal(startInputSchema.parse({ slug: "guymullerlaw", visitorId: "3f2a9c1e-4b7d-4e8f-9a0b-1c2d3e4f5a6b" }).visitorId, "3f2a9c1e-4b7d-4e8f-9a0b-1c2d3e4f5a6b");
  }],
  ["rates interest from visits", () => {
    const none: LeadTotals = { visits: 0, returningVisits: 0, activeMs: 0, maxScrollPct: 0, ctaClicks: 0, siteInteractions: 0, fullPreviewOpens: 0 };
    const opened = (over: Partial<LeadTotals>): LeadTotals => ({ ...none, visits: 1, ...over });
    assert.equal(heatOf(none).heat, "unopened");
    assert.deepEqual(heatOf(opened({ activeMs: 5_000, ctaClicks: 1 })), { heat: "hot", reason: "Clicked Book" });
    assert.equal(heatOf(opened({ visits: 2, returningVisits: 1, activeMs: 130_000 })).heat, "hot");
    assert.equal(heatOf(opened({ activeMs: 200_000 })).heat, "hot");
    assert.equal(heatOf(opened({ activeMs: 130_000 })).heat, "warm");
    assert.equal(heatOf(opened({ activeMs: 10_000, siteInteractions: 1 })).heat, "warm");
    assert.deepEqual(heatOf(opened({ activeMs: 10_000, fullPreviewOpens: 1 })), { heat: "warm", reason: "Opened the full preview" });
    assert.equal(heatOf(opened({ activeMs: 10_000, maxScrollPct: 70 })).heat, "warm");
    assert.deepEqual(heatOf(opened({ activeMs: 8_000 })), { heat: "cold", reason: "Opened, left after 8s" });
    assert.deepEqual(heatOf(opened({ activeMs: 0 })), { heat: "cold", reason: "Opened, left right away" });
  }],
];
