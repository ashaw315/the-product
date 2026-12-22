import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/core/history (PM-2-11): each sprint's one-sentence core, newest first and
// largest, with the sprint in a fixed column and a link to the timeline. Sprint 1
// is taken from the record. The sprint record is mocked.

const spine = { getRoadmap: vi.fn(), getRuns: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRoadmap: () => spine.getRoadmap(),
  getRuns: () => spine.getRuns(),
  getSpec: vi.fn(async () => null),
}));

import CoreHistory from "../app/app/core/history/page";

const ONE = "Show the team at work so a founder can see every decision.";
const TWO = "Put the next plan on the record before it is built.";

describe("/app/core/history", () => {
  beforeEach(() => {
    spine.getRoadmap.mockResolvedValue([
      { number: 1, title: "First core", vision: ONE, shipped: true },
      { number: 2, title: "Second core", vision: TWO, shipped: false },
    ]);
    spine.getRuns.mockResolvedValue([]);
  });

  it("lists each sprint's core, newest sprint first", async () => {
    const html = renderToStaticMarkup(await CoreHistory());
    expect(html).toContain(TWO);
    expect(html).toContain(ONE);
    expect(html.indexOf("Sprint 2")).toBeLessThan(html.indexOf("Sprint 1"));
    expect(html.indexOf(TWO)).toBeLessThan(html.indexOf(ONE));
  });

  it("sets the newest core in the largest type", async () => {
    const html = renderToStaticMarkup(await CoreHistory());
    expect(html).toMatch(new RegExp(`class="declarative">${TWO}`));
    expect(html).toMatch(new RegExp(`class="heading">${ONE}`));
  });

  it("links each sprint to the timeline", async () => {
    const html = renderToStaticMarkup(await CoreHistory());
    expect(html.match(/href="\/app\/sprints\/timeline"/g)?.length).toBe(2);
  });
});
