import assert from "node:assert/strict";
import { isValidSlug, slugFromName } from "../../src/lib/slug";

export const tests: Array<[string, () => void]> = [
  ["lead name becomes a joined lowercase slug", () => {
    assert.equal(slugFromName("Guy Muller Law"), "guymullerlaw");
  }],
  ["accents and punctuation are dropped, & becomes and", () => {
    assert.equal(slugFromName("Café Délice & Co."), "cafedeliceandco");
  }],
  ["generated slugs are valid", () => {
    assert.ok(isValidSlug(slugFromName("Acme Dental")));
  }],
  ["hyphenated custom slugs are valid", () => {
    assert.ok(isValidSlug("guy-muller-law"));
  }],
  ["uppercase, spaces, leading/double hyphens and one character are rejected", () => {
    for (const bad of ["GuyMuller", "guy muller", "-guy", "guy--muller", "guy-", "g", ""]) {
      assert.equal(isValidSlug(bad), false, bad);
    }
  }],
];
