import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/glossary (PM-1-13): at least ten terms, each defined in one sentence, in
// alphabetical order, and every mention of a defined term inside a definition
// linked to its own entry.

import Glossary from "../app/app/glossary/page";

function terms(html: string): string[] {
  return [...html.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]);
}

describe("/app/glossary", () => {
  const html = renderToStaticMarkup(<Glossary />);

  it("defines at least ten terms", () => {
    expect(terms(html).length).toBeGreaterThanOrEqual(10);
  });

  it("lists the terms in alphabetical order", () => {
    const list = terms(html);
    expect([...list].sort((a, b) => a.localeCompare(b))).toEqual(list);
  });

  it("gives each term one sentence", () => {
    for (const d of html.matchAll(/<dd>(.*?)<\/dd>/g)) {
      const text = d[1].replace(/<[^>]+>/g, "");
      expect(text.split(/[.!?](\s|$)/).filter((s) => s.trim()).length).toBe(1);
    }
  });

  it("links every mention of another defined term", () => {
    const list = terms(html);
    for (const d of html.matchAll(/<dd>(.*?)<\/dd>/g)) {
      const unlinked = d[1].replace(/<a [^>]*>.*?<\/a>/g, "");
      for (const term of list) expect(unlinked.toLowerCase()).not.toContain(term.toLowerCase());
    }
  });
});
