import assert from "node:assert/strict";
import {
  deviceFromUserAgent,
  describeEvent,
  engagementOf,
  eventInputSchema,
  formatOffset,
  formatDuration,
  formatShare,
  heatOf,
  mergeSectionMs,
  parseRange,
  parseSectionMs,
  pingInputSchema,
  rangeStart,
  sellingAngle,
  snippetClickSchema,
  snippetMessageSchema,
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
      startedBooking: false,
      copiedText: false,
      usedBrowserTools: false,
      reRead: false,
      tabSwitches: 0,
      rageClicks: 0,
      faqsOpened: 0,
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
    const none: LeadTotals = { visits: 0, returningVisits: 0, activeMs: 0, maxScrollPct: 0, ctaClicks: 0, siteInteractions: 0, fullPreviewOpens: 0, bookingStarts: 0, keepsakes: 0 };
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
  ["accepts every micro-interaction event", () => {
    const ok = (event: object) => assert.ok(eventInputSchema.safeParse({ viewId: VIEW, ...event }).success, JSON.stringify(event));
    ok({ type: "SESSION_CONTEXT", data: { viewportW: 1440, viewportH: 900, screenW: 1920, screenH: 1080, dpr: 2, touch: false, language: "en-GB", timezone: "Europe/London", darkMode: true, reducedMotion: false } });
    ok({ type: "TAB_AWAY", data: { ms: 42_000.4 } });
    ok({ type: "IDLE", data: { ms: 31_000 } });
    ok({ type: "EXIT_INTENT", data: { section: "scorecard" } });
    ok({ type: "EXIT_INTENT", data: { section: null } });
    ok({ type: "SCROLL_DEPTH", data: { pct: 75 } });
    ok({ type: "SCROLL_BACK", data: { section: "findings", px: 820 } });
    ok({ type: "SECTION_REVISIT", data: { section: "offer" } });
    ok({ type: "LINK_CLICK", data: { label: "Scroll Below", href: null, kind: "button", section: "compare" } });
    ok({ type: "RAGE_CLICK", data: { x: 300, y: 4000, clicks: 4, section: "hero", target: "page" } });
    ok({ type: "COMPARE_HOVER", side: "AFTER", data: { ms: 6400 } });
    ok({ type: "FULL_PREVIEW_CLOSE", data: { ms: 95_000 } });
    ok({ type: "ITEM_DWELL", data: { group: "scorecard", label: "Largest Contentful Paint", ms: 4200, via: "view" } });
    ok({ type: "TEXT_COPY", data: { where: "page", section: "scorecard", text: "6.8s", length: 4 } });
    ok({ type: "TEXT_SELECT", data: { where: "rebuild", section: null, text: "Free quote", length: 10 } });
    ok({ type: "SHORTCUT", data: { action: "print" } });
    ok({ type: "FAQ_CLOSE", data: { question: "Do we change hosts?", ms: 8000 } });
    ok({ type: "BOOKING_START", data: {} });
    ok({ type: "REBUILD_SCROLL", side: "AFTER", data: { path: "/", pct: 60 } });
    ok({ type: "REBUILD_PAGE", side: "AFTER", data: { path: "/services", title: "Services" } });
    ok({ type: "REBUILD_HOVER", side: "AFTER", data: { path: "/", tag: "a", label: "Pricing", href: "/pricing", ms: 1800 } });
    ok({ type: "REBUILD_FORM", side: "AFTER", data: { path: "/contact", action: "focus", field: "Email", form: null } });
    ok({ type: "CTA_CLICK", data: { href: "#cta", where: "intro" } });
    ok({ type: "DIVIDER_MOVE", data: { split: 20, via: "slider" } });
  }],
  ["rejects malformed micro-interaction events", () => {
    const bad = (event: object, why: string) => assert.equal(eventInputSchema.safeParse({ viewId: VIEW, ...event }).success, false, why);
    bad({ type: "SCROLL_DEPTH", data: { pct: 30 } }, "only the four milestones");
    bad({ type: "SECTION_REVISIT", data: { section: "pricing" } }, "unknown section");
    bad({ type: "SHORTCUT", data: { action: "copy" } }, "unknown shortcut");
    bad({ type: "LINK_CLICK", data: { label: "x", href: null, kind: "popup", section: null } }, "unknown link kind");
    bad({ type: "CTA_CLICK", data: { href: "#cta", where: "footer" } }, "unknown button place");
    bad({ type: "COMPARE_HOVER", data: { ms: 1000 } }, "needs a side");
    bad({ type: "REBUILD_SCROLL", side: "BEFORE", data: { path: "/", pct: 10 } }, "rebuild events are for our side only");
    bad({ type: "TAB_AWAY", data: { ms: -5 } }, "negative time");
    bad({ type: "ITEM_DWELL", data: { group: "scorecard", label: "x", ms: 1000, via: "tap" } }, "unknown way");
  }],
  ["trims and truncates copied text", () => {
    const parsed = eventInputSchema.parse({ viewId: VIEW, type: "TEXT_COPY", data: { where: "page", section: null, text: "  " + "x".repeat(500) + "  ", length: 500 } });
    assert.equal((parsed.data as { text: string }).text.length, 120);
  }],
  ["accepts the rebuild snippet's messages and drops anything extra", () => {
    const base = { source: "bsq-preview", path: "/services" };
    assert.ok(snippetMessageSchema.safeParse({ ...base, type: "scroll", pct: 40 }).success);
    assert.ok(snippetMessageSchema.safeParse({ ...base, type: "page", title: "Services" }).success);
    assert.ok(snippetMessageSchema.safeParse({ ...base, type: "hover", ms: 1200, tag: "a", label: "Pricing", href: "/pricing" }).success);
    assert.ok(snippetMessageSchema.safeParse({ ...base, type: "form", action: "focus", field: "Email", form: null }).success);
    assert.ok(snippetMessageSchema.safeParse({ ...base, type: "copy", text: "hello", length: 5 }).success);
    assert.ok(snippetMessageSchema.safeParse({ ...base, type: "select", text: "hello", length: 5 }).success);
    assert.ok(snippetMessageSchema.safeParse(click).success);
    assert.equal(snippetMessageSchema.safeParse({ ...base, source: "someone-else", type: "scroll", pct: 40 }).success, false);
    assert.equal(snippetMessageSchema.safeParse({ ...base, type: "keypress", key: "a" }).success, false, "no keystrokes");
    const form = snippetMessageSchema.parse({ ...base, type: "form", action: "focus", field: "Email", form: null, value: "me@x.com" }) as Record<string, unknown>;
    assert.equal("value" in form, false, "a typed value is never carried");
  }],
  ["summarizes the small things a visit did", () => {
    const summary = summarizeVisit([
      { type: "BOOKING_START" },
      { type: "TEXT_COPY" },
      { type: "SHORTCUT" },
      { type: "SCROLL_BACK" },
      { type: "TAB_AWAY" },
      { type: "TAB_AWAY" },
      { type: "RAGE_CLICK" },
      { type: "FAQ_OPEN" },
    ]);
    assert.equal(summary.startedBooking, true);
    assert.equal(summary.copiedText, true);
    assert.equal(summary.usedBrowserTools, true);
    assert.equal(summary.reRead, true);
    assert.equal(summary.tabSwitches, 2);
    assert.equal(summary.rageClicks, 1);
    assert.equal(summary.faqsOpened, 1);
  }],
  ["formats offsets into a visit", () => {
    assert.equal(formatOffset(0), "0:00");
    assert.equal(formatOffset(42_400), "0:42");
    assert.equal(formatOffset(312_000), "5:12");
    assert.equal(formatOffset(3_725_000), "1:02:05");
    assert.equal(formatOffset(-5), "0:00");
  }],
  ["describes events in plain words", () => {
    assert.equal(describeEvent({ type: "SECTION_VIEW", data: { section: "scorecard" } }), "Scrolled to Scorecard");
    assert.equal(describeEvent({ type: "CTA_CLICK", data: { href: "cal:khaled/strategy", where: "booking" } }), "Booked a call");
    assert.equal(describeEvent({ type: "CTA_CLICK", data: { href: "#cta", where: "intro" } }), "Clicked Book 15 minutes (intro)");
    assert.equal(describeEvent({ type: "TAB_AWAY", data: { ms: 95_000 } }), "Left the tab for 1m 35s and came back");
    assert.equal(describeEvent({ type: "COMPARE_HOVER", side: "BEFORE", data: { ms: 4000 } }), "Held the mouse over their site for 4s");
    assert.equal(describeEvent({ type: "TEXT_COPY", data: { text: "6.8s", where: "page" } }), "Copied \u201c6.8s\u201d");
    assert.equal(describeEvent({ type: "SHORTCUT", data: { action: "find" } }), "Searched the page (Find)");
    assert.equal(describeEvent({ type: "ITEM_DWELL", data: { group: "pillar", label: "Speed", ms: 5000, via: "hover" } }), "Hovered \u201cSpeed\u201d (pillar) for 5s");
    assert.equal(describeEvent({ type: "REBUILD_FORM", side: "AFTER", data: { action: "focus", field: "Email" } }), "Started filling \u201cEmail\u201d on our rebuild");
    assert.equal(describeEvent({ type: "SOMETHING_NEW", data: {} }), "SOMETHING_NEW");
    assert.equal(describeEvent({ type: "SECTION_VIEW", data: null }), "Scrolled to a section");
  }],
  ["adds the micro-interactions up", () => {
    const e = engagementOf([
      { type: "ITEM_DWELL", viewId: "a", data: { group: "scorecard", label: "Speed", ms: 4000, via: "view" } },
      { type: "ITEM_DWELL", viewId: "b", data: { group: "scorecard", label: "Speed", ms: 3000, via: "hover" } },
      { type: "ITEM_DWELL", viewId: "a", data: { group: "pillar", label: "SEO", ms: 2000, via: "view" } },
      { type: "FAQ_OPEN", data: { question: "Price?" } },
      { type: "FAQ_CLOSE", data: { question: "Price?", ms: 9000 } },
      { type: "FAQ_OPEN", data: { question: "Price?" } },
      { type: "TEXT_COPY", data: { where: "page", text: "6.8s" } },
      { type: "TEXT_SELECT", data: { where: "page", text: "6.8s" } },
      { type: "COMPARE_HOVER", side: "BEFORE", data: { ms: 2000 } },
      { type: "COMPARE_HOVER", side: "AFTER", data: { ms: 7000 } },
      { type: "FULL_PREVIEW_CLOSE", data: { ms: 60_000 } },
      { type: "LINK_CLICK", data: { label: "Full scorecard", href: "#scorecard", kind: "internal" } },
      { type: "LINK_CLICK", data: { label: "Full scorecard", href: "#scorecard", kind: "internal" } },
      { type: "REBUILD_PAGE", data: { path: "/pricing" } },
      { type: "REBUILD_SCROLL", data: { path: "/pricing", pct: 40 } },
      { type: "REBUILD_SCROLL", data: { path: "/pricing", pct: 80 } },
      { type: "REBUILD_HOVER", data: { label: "Pricing", href: "/pricing", ms: 1500 } },
      { type: "REBUILD_FORM", data: { field: "Email", action: "focus" } },
      { type: "REBUILD_FORM", data: { field: "Email", action: "submit" } },
      { type: "TAB_AWAY", data: { ms: 20_000 } },
      { type: "SHORTCUT", data: { action: "find" } },
      { type: "SHORTCUT", data: { action: "print" } },
      { type: "BOOKING_START", data: {} },
      { type: "RAGE_CLICK", data: {} },
    ]);
    assert.deepEqual(e.items[0], { group: "scorecard", label: "Speed", ms: 7000, viewers: 2 });
    assert.deepEqual(e.groups[0], { group: "scorecard", ms: 7000 });
    assert.deepEqual(e.questions, [{ question: "Price?", opens: 2, ms: 9000 }]);
    assert.deepEqual(e.copied, [{ text: "6.8s", where: "page", copies: 1, selects: 1 }]);
    assert.deepEqual(e.compare, { beforeMs: 2000, afterMs: 7000 });
    assert.deepEqual(e.fullPreview, { closes: 1, ms: 60_000 });
    assert.deepEqual(e.links, [{ label: "Full scorecard", href: "#scorecard", kind: "internal", clicks: 2 }]);
    assert.deepEqual(e.rebuild.pages, [{ path: "/pricing", opens: 1, maxScrollPct: 80 }]);
    assert.deepEqual(e.rebuild.hovers, [{ label: "Pricing", href: "/pricing", ms: 1500, count: 1 }]);
    assert.deepEqual(e.rebuild.forms, [{ name: "Email", focuses: 1, submits: 1 }]);
    assert.equal(e.counts.tabAways, 1);
    assert.equal(e.counts.tabAwayMs, 20_000);
    assert.equal(e.counts.shortcuts.find, 1);
    assert.equal(e.counts.shortcuts.print, 1);
    assert.equal(e.counts.bookingStarts, 1);
    assert.equal(e.counts.rageClicks, 1);
  }],
  ["engagementOf copes with nothing and with odd data", () => {
    const empty = engagementOf([]);
    assert.equal(empty.items.length, 0);
    assert.equal(empty.counts.tabAways, 0);
    const odd = engagementOf([{ type: "ITEM_DWELL", data: null }, { type: "TEXT_COPY", data: "x" }, { type: "UNKNOWN", data: {} }]);
    assert.equal(odd.items.length, 0);
    assert.equal(odd.copied.length, 0);
  }],
  ["finds where their attention went and the angle that follows", () => {
    const e = engagementOf([
      { type: "ITEM_DWELL", viewId: "a", data: { group: "case-study", label: "Acme Dental", ms: 12_000, via: "view" } },
      { type: "ITEM_DWELL", viewId: "a", data: { group: "scorecard", label: "Speed", ms: 3000, via: "view" } },
    ]);
    const angle = sellingAngle({ scorecard: 10_000, findings: 4000, proof: 60_000, faq: 5000, compare: 8000 }, e);
    assert.equal(angle.topics[0].key, "proof");
    assert.equal(angle.lead?.key, "proof");
    assert.ok(angle.lead?.reasons.some((r) => r.includes("Acme Dental")));
    assert.ok(Math.abs(angle.topics.reduce((sum, t) => sum + t.share, 0) - 1) < 1e-9);
    // Time in the full preview counts for the rebuild itself.
    const preview = engagementOf([{ type: "FULL_PREVIEW_CLOSE", data: { ms: 90_000 } }]);
    assert.equal(sellingAngle({ scorecard: 10_000 }, preview).lead?.key, "design");
    // Too little time to say anything.
    assert.equal(sellingAngle({ scorecard: 3000 }, engagementOf([])).lead, null);
    assert.equal(sellingAngle({}, engagementOf([])).lead, null);
  }],
  ["starting to book is hot; copying or printing is warm", () => {
    const none: LeadTotals = { visits: 1, returningVisits: 0, activeMs: 10_000, maxScrollPct: 20, ctaClicks: 0, siteInteractions: 0, fullPreviewOpens: 0 };
    assert.deepEqual(heatOf({ ...none, bookingStarts: 1 }), { heat: "hot", reason: "Started picking a time" });
    assert.equal(heatOf({ ...none, keepsakes: 1 }).heat, "warm");
    assert.equal(heatOf(none).heat, "cold");
    assert.equal(heatOf({ ...none, ctaClicks: 1, bookingStarts: 1 }).reason, "Clicked Book");
  }],
];
