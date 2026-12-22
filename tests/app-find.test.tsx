import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import Find from "../app/app/find/page";
import { FindPage, matchPages } from "../app/components/FindPage";
import { APP_PAGES } from "../app/components/app-pages";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

// /app/find (PM-2-13): one search box over every page of the app. The full list
// lists each page with its title and its line; a word narrows the list as it is
// typed; no word that matches nothing gets one plain sentence.

describe("/app/find", () => {
  it("renders the full list of every app page with its title and line", () => {
    const html = renderToStaticMarkup(<FindPage />);
    expect(matchPages("")).toHaveLength(APP_PAGES.length);
    for (const p of APP_PAGES) {
      expect(html).toContain(p.title);
      expect(html).toContain(p.description);
    }
  });

  it("lists a page for every page file under app/app", () => {
    const pages = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const at = path.join(dir, name);
        if (statSync(at).isDirectory()) return pages(at);
        return name === "page.tsx" ? [at] : [];
      });
    const routes = pages("app/app").map((f) => {
      const rel = path.relative("app/app", path.dirname(f));
      return rel ? `/app/${rel}` : "/app";
    });
    for (const route of routes) expect(APP_PAGES.map((p) => p.href)).toContain(route);
  });

  it("filters the list by a word as it is typed", () => {
    const found = matchPages("pressed");
    expect(found.map((p) => p.href)).toEqual(expect.arrayContaining(["/app/pressed"]));
    expect(found.length).toBeLessThan(APP_PAGES.length);
    expect(matchPages("zzz-no-such-word")).toEqual([]);
  });

  it("says in one plain sentence when nothing matches", () => {
    const html = renderToStaticMarkup(<FindPage initialQuery="zzz-no-such-word" />);
    expect(html).toContain("No page matches");
    expect(html).not.toContain('data-element="find.results"');
  });

  it("is built from the parts and sets no inline styles", () => {
    expect(readFileSync("app/app/find/page.tsx", "utf8")).not.toMatch(/style=/);
    expect(Find()).toBeTruthy();
  });
});
