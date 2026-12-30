import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/words (PM-3-10): each sprint's recorded quote, exactly as written, newest
// first, each linked to the sprint's decisions. The sprint record is mocked.

vi.mock("@/lib/spine", () => ({
  getResearch: async () => [
    { number: 1, user_research: "I need to see why each change was made", created_at: null },
    { number: 2, user_research: "Show me the first step without reading the rest", created_at: null },
  ],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
}));

import Page from "../app/app/words/page";

describe("/app/words", () => {
  it("shows each sprint's quote exactly as recorded, newest first", async () => {
    const html = renderToStaticMarkup(await Page());
    const newest = html.indexOf("Show me the first step without reading the rest");
    const older = html.indexOf("I need to see why each change was made");
    expect(newest).toBeGreaterThan(-1);
    expect(older).toBeGreaterThan(-1);
    expect(newest).toBeLessThan(older);
  });

  it("sets the newest quote in the largest type", async () => {
    const html = renderToStaticMarkup(await Page());
    const latest = html.slice(html.indexOf("words.latest"), html.indexOf("words.older"));
    expect(latest).toContain('class="hero"');
    expect(latest).toContain("Show me the first step without reading the rest");
  });

  it("links each quote to its sprint's decisions", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain('href="/app/decisions#sprint-2"');
    expect(html).toContain('href="/app/decisions#sprint-1"');
  });

  it("shows no panel member's words as a customer quote", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).not.toMatch(/panel/i);
  });
});
