import assert from "node:assert/strict";
import { isPrivateIp, locationLabel, networkFromOrg, visitorGeo } from "../../src/lib/visitor-geo";

const headers = (values: Record<string, string>) => ({ get: (name: string) => values[name.toLowerCase()] ?? null });

export const tests: Array<[string, () => void]> = [
  ["reads the client IP and Vercel geo headers", () => {
    const geo = visitorGeo(
      headers({
        "x-forwarded-for": "203.0.113.7, 10.0.0.2",
        "x-vercel-ip-country": "br",
        "x-vercel-ip-country-region": "SP",
        "x-vercel-ip-city": "S%C3%A3o%20Paulo",
      }),
    );
    assert.deepEqual(geo, { ipAddress: "203.0.113.7", country: "BR", region: "SP", city: "São Paulo" });
  }],
  ["gives nulls when the host sends nothing (local dev)", () => {
    assert.deepEqual(visitorGeo(headers({})), { ipAddress: null, country: null, region: null, city: null });
  }],
  ["drops private, loopback and malformed addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.9", "172.20.0.1", "::1", "fe80::1", "fd00::1", "::ffff:10.0.0.1"]) {
      assert.equal(isPrivateIp(ip), true, ip);
      assert.equal(visitorGeo(headers({ "x-forwarded-for": ip })).ipAddress, null, ip);
    }
    assert.equal(visitorGeo(headers({ "x-forwarded-for": "not an ip" })).ipAddress, null);
    assert.equal(isPrivateIp("172.32.0.1"), false);
    assert.equal(visitorGeo(headers({ "x-real-ip": "2001:db8::1" })).ipAddress, "2001:db8::1");
  }],
  ["ignores a country that isn't two letters and keeps a malformed city as sent", () => {
    const geo = visitorGeo(headers({ "x-vercel-ip-country": "XYZ", "x-vercel-ip-city": "100%" }));
    assert.equal(geo.country, null);
    assert.equal(geo.city, "100%");
  }],
  ["labels a place from city and country, falling back to region", () => {
    assert.equal(locationLabel({ city: "Berlin", country: "DE" }), "Berlin, Germany");
    assert.equal(locationLabel({ region: "CA", country: "US" }), "CA, United States");
    assert.equal(locationLabel({ country: "GB" }), "United Kingdom");
    assert.equal(locationLabel({}), "");
  }],
  ["strips the ASN from an ipinfo org", () => {
    assert.equal(networkFromOrg("AS15169 Google LLC"), "Google LLC");
    assert.equal(networkFromOrg("Acme Ltd"), "Acme Ltd");
    assert.equal(networkFromOrg(undefined), null);
    assert.equal(networkFromOrg("AS1 "), null);
  }],
];
