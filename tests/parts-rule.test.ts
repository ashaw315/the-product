import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pageUsesParts } from "../ci/guard.mjs";

// Every page on the site is built from the shared parts: it opens with the
// PageHeader and sets no inline styles. The guard holds each changed page to
// this; this test holds the whole site to it, so the rule starts true.

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const at = path.join(dir, name);
    if (statSync(at).isDirectory()) return pages(at);
    return name === "page.tsx" ? [at] : [];
  });
}

describe("the parts rule", () => {
  const all = pages("app");

  it("finds the site's pages", () => {
    expect(all.length).toBeGreaterThan(10);
  });

  for (const file of all) {
    it(`${file} is built from the shared parts`, () => {
      expect(pageUsesParts(file, readFileSync(file, "utf8"))).toBe(true);
    });
  }
});
