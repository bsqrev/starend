import assert from "node:assert/strict";
import { AUTH_RULES, authLimiterWho, bucketKey, clientAddress, requestIp, retryAfterSeconds } from "../../src/lib/rate-limit";

const headers = (init: Record<string, string>) => ({ get: (name: string) => init[name.toLowerCase()] ?? null });

const baseTests: Array<[string, () => void]> = [
  ["the client is the first x-forwarded-for entry, trimmed", () => {
    assert.equal(requestIp(headers({ "x-forwarded-for": " 203.0.113.9 , 10.0.0.1" })), "203.0.113.9");
  }],
  ["x-real-ip is the fallback and a missing header is 'unknown'", () => {
    assert.equal(requestIp(headers({ "x-real-ip": "198.51.100.4" })), "198.51.100.4");
    assert.equal(requestIp(headers({})), "unknown");
  }],
  ["junk or oversized values cannot become keys", () => {
    assert.equal(requestIp(headers({ "x-forwarded-for": "not an ip; drop table" })), "unknown");
    assert.equal(requestIp(headers({ "x-forwarded-for": "1".repeat(200) })), "unknown");
  }],
  ["a port, brackets or a zone are stripped before the address is used", () => {
    assert.equal(requestIp(headers({ "x-forwarded-for": "203.0.113.9:51234" })), "203.0.113.9");
    assert.equal(requestIp(headers({ "x-forwarded-for": "[2001:db8::1]:443" })), "2001:db8:0:0");
    assert.equal(requestIp(headers({ "x-forwarded-for": "fe80::1%eth0" })), "fe80:0:0:0");
  }],
  ["IPv6 clients are keyed by their /64, so rotating the host part does not dodge a limit", () => {
    const a = requestIp(headers({ "x-forwarded-for": "2001:db8:aaaa:bbbb:1111:2222:3333:4444" }));
    const b = requestIp(headers({ "x-forwarded-for": "2001:db8:aaaa:bbbb:ffff:eeee:dddd:cccc" }));
    const c = requestIp(headers({ "x-forwarded-for": "2001:db8:aaaa:cccc::1" }));
    assert.equal(a, b);
    assert.notEqual(a, c);
    assert.equal(a, "2001:db8:aaaa:bbbb");
  }],
  ["a malformed x-forwarded-for falls back to x-real-ip instead of everyone sharing one bucket", () => {
    assert.equal(requestIp(headers({ "x-forwarded-for": "garbage here", "x-real-ip": "198.51.100.4" })), "198.51.100.4");
    assert.equal(requestIp(headers({ "x-forwarded-for": "garbage here" })), "unknown");
  }],
  ["the audit trail keeps the full address, the limiter keeps the /64", () => {
    const h = headers({ "x-forwarded-for": "2001:db8:aaaa:bbbb:1:2:3:4" });
    assert.equal(clientAddress(h), "2001:db8:aaaa:bbbb:1:2:3:4");
    assert.equal(requestIp(h), "2001:db8:aaaa:bbbb");
    assert.equal(clientAddress(headers({ "x-forwarded-for": "203.0.113.9:443" })), "203.0.113.9");
    assert.equal(clientAddress(headers({})), null);
  }],
  ["an IPv4-mapped IPv6 client is its IPv4 address, for the audit trail and for the limiter", () => {
    const h = headers({ "x-forwarded-for": "::ffff:203.0.113.9" });
    assert.equal(clientAddress(h), "203.0.113.9");
    assert.equal(requestIp(h), "203.0.113.9");
    assert.equal(requestIp(headers({ "x-forwarded-for": "::ffff:cb00:7109" })), "203.0.113.9");
  }],
  ["an IPv4 address has one spelling: leading zeros and out-of-range octets are not addresses", () => {
    for (const bad of ["010.1.1.1", "01.2.3.4", "1.2.3.04", "256.1.1.1", "1.2.3"]) assert.equal(requestIp(headers({ "x-forwarded-for": bad })), "unknown", bad);
    assert.equal(requestIp(headers({ "x-forwarded-for": "10.1.1.1" })), "10.1.1.1");
    assert.equal(requestIp(headers({ "x-forwarded-for": "0.0.0.0" })), "0.0.0.0");
  }],
  ["a bucket key is stable inside a window and changes at the boundary", () => {
    const w = 60_000;
    const start = 60_000 * 1000; // the start of a window
    const a = bucketKey("track", "1.2.3.4", w, start);
    const b = bucketKey("track", "1.2.3.4", w, start + 30_000);
    const c = bucketKey("track", "1.2.3.4", w, start + 60_000);
    assert.equal(a, b);
    assert.notEqual(a, c);
    assert.ok(a.startsWith("app:track:1.2.3.4:"));
  }],
  ["retry-after is the time left in the window, at least one second", () => {
    assert.equal(retryAfterSeconds(60_000, 120_000 + 59_500), 1);
    assert.equal(retryAfterSeconds(60_000, 120_000), 60);
  }],
];


const authTests: Array<[string, () => void]> = [
  ["the two paths with their own rule keep their own counter", () => {
    assert.equal(authLimiterWho("203.0.113.9|/sign-in/email"), "203.0.113.9|/sign-in/email");
    assert.equal(authLimiterWho("203.0.113.9|/change-password"), "203.0.113.9|/change-password");
  }],
  ["any other path shares one counter per address, so random paths cannot create rows without bound", () => {
    const a = authLimiterWho("203.0.113.9|/random-1");
    const b = authLimiterWho("203.0.113.9|/random-2/../x");
    assert.equal(a, b);
    assert.notEqual(a, authLimiterWho("203.0.113.10|/random-1"));
    assert.ok(a.length < 80);
  }],
  ["every path with its own rule keeps its own counter (one list drives both)", () => {
    assert.ok(Object.keys(AUTH_RULES).length >= 2);
    for (const path of Object.keys(AUTH_RULES)) assert.equal(authLimiterWho(`203.0.113.9|${path}`), `203.0.113.9|${path}`, path);
  }],
  ["a key with no path, or a huge one, is still bounded", () => {
    assert.equal(authLimiterWho("203.0.113.9"), "203.0.113.9|*");
    assert.ok(authLimiterWho("x".repeat(500) + "|/a").length <= 80);
  }],
];

export const tests: Array<[string, () => void]> = [...baseTests, ...authTests];
