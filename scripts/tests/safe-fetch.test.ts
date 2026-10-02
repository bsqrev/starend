import assert from "node:assert/strict";
import { PrivateTargetError, guardedFetch, isNonPublicIp, isBlockedHostname } from "../../src/lib/safe-fetch";

const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];
const res = (status: number, location?: string) => new Response(null, { status, headers: location ? { location } : {} });

export const tests: Array<[string, () => void | Promise<void>]> = [
  ["private, loopback, link-local, CGNAT and reserved IPv4 are not public", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255"]) {
      assert.ok(isNonPublicIp(ip), ip);
    }
  }],
  ["private IPv6 and IPv4-mapped private addresses are not public", () => {
    for (const ip of ["::1", "::", "fe80::1", "fc00::1", "fd12:3456::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "ff02::1"]) {
      assert.ok(isNonPublicIp(ip), ip);
    }
  }],
  ["ordinary public addresses pass", () => {
    for (const ip of ["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"]) {
      assert.equal(isNonPublicIp(ip), false, ip);
    }
  }],
  ["internal hostnames are blocked, normal ones are not", () => {
    for (const host of ["localhost", "app.localhost", "printer.local", "db.internal", "metadata.google.internal", "intranet"]) {
      assert.ok(isBlockedHostname(host), host);
    }
    assert.equal(isBlockedHostname("example.com"), false);
    assert.equal(isBlockedHostname("guymullerlaw.vercel.app"), false);
  }],
  ["a URL whose host resolves to a private address is refused before any request", async () => {
    let called = false;
    await assert.rejects(
      guardedFetch("https://sneaky.test/", {}, { lookup: async () => [{ address: "10.0.0.5", family: 4 }], fetch: async () => ((called = true), res(200)) }),
      PrivateTargetError,
    );
    assert.equal(called, false);
  }],
  ["decimal and hex IP spellings are caught (the URL parser normalises them)", async () => {
    for (const url of ["http://2130706433/", "http://0x7f.1/", "http://[::1]/", "http://127.1/"]) {
      await assert.rejects(guardedFetch(url, {}, { lookup: publicLookup, fetch: async () => res(200) }), PrivateTargetError, url);
    }
  }],
  ["a redirect to the cloud metadata address is refused on the second hop", async () => {
    const seen: string[] = [];
    await assert.rejects(
      guardedFetch("https://ok.test/", {}, {
        lookup: publicLookup,
        fetch: async (url) => (seen.push(String(url)), res(302, "http://169.254.169.254/latest/meta-data/")),
      }),
      PrivateTargetError,
    );
    assert.deepEqual(seen, ["https://ok.test/"]);
  }],
  ["non-http schemes are refused, redirect loops stop", async () => {
    await assert.rejects(guardedFetch("file:///etc/passwd", {}, { lookup: publicLookup, fetch: async () => res(200) }), PrivateTargetError);
    await assert.rejects(
      guardedFetch("https://loop.test/", {}, { lookup: publicLookup, fetch: async () => res(302, "https://loop.test/") }),
      /too many redirects/i,
    );
  }],
  ["a public site with a normal redirect chain works and returns the final response", async () => {
    let n = 0;
    const out = await guardedFetch("https://a.test/", {}, {
      lookup: publicLookup,
      fetch: async () => (n++ === 0 ? res(301, "/home") : res(200)),
    });
    assert.equal(out.status, 200);
    assert.equal(n, 2);
  }],
  ["private targets can be allowed explicitly for local development", async () => {
    const out = await guardedFetch("http://localhost:3000/", {}, { lookup: async () => [{ address: "127.0.0.1", family: 4 }], fetch: async () => res(200), allowPrivate: true });
    assert.equal(out.status, 200);
  }],
];
