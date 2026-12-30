import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/find (PM-3-8): every app page with its title and a one-line description,
// a filter by a word as the visitor types, and one plain sentence when nothing
// matches. Nothing is fetched; the test confirms the filter sends nothing.

import { FindPages, pagesMatching } from "../app/components/FindPages";
import { APP_PAGES } from "../app/components/app-pages";
import Page from "../app/app/find/page";

describe("/app/find", () => {
  it("renders the full list of app pages, each with its title and description", () => {
    const html = renderToStaticMarkup(<FindPages />);
    for (const p of APP_PAGES) {
      expect(html).toContain(`find.page-${p.slug}`);
      expect(html).toContain(p.description.replace(/'/g, "&#x27;"));
    }
    expect(html).toContain('placeholder="Type a word"');
  });

  it("filters the list by a word, in order, and matches title or description", () => {
    expect(pagesMatching("deprecated").map((p) => p.slug)).toEqual(["deprecated"]);
    expect(pagesMatching("  SHARE ").map((p) => p.slug)).toContain("share");
    expect(pagesMatching("").length).toBe(APP_PAGES.length);
  });

  it("says so in one plain sentence when nothing matches", () => {
    const html = renderToStaticMarkup(<FindPages initialQuery="zzqq-no-match" />);
    expect(html).toContain("No page has that word. Try another.");
    expect(html).not.toContain("find.page-start");
  });

  it("renders the page with its headline and search box, and no network access", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const html = renderToStaticMarkup(Page());
    expect(html).toContain("Find a page");
    expect(html).toContain('aria-label="Find a page"');
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
