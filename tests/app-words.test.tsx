import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/words (PM-2-16): each sprint's research quoted exactly as recorded, newest
// first, each linked to the sprint's decisions. The research record is mocked.

const getResearch = vi.fn();
vi.mock("@/lib/spine", () => ({ getResearch: () => getResearch() }));

import Words from "../app/app/words/page";

const NEW = "The reports arrive too late to act on.";
const OLD = "I want to see why it chose the work.";

describe("/app/words", () => {
  beforeEach(() => {
    getResearch.mockResolvedValue([
      { number: 1, user_research: OLD, created_at: "2026-12-01" },
      { number: 2, user_research: NEW, created_at: "2026-12-08" },
    ]);
  });

  it("shows each sprint's quote exactly as recorded, newest first", async () => {
    const html = renderToStaticMarkup(await Words());
    expect(html).toContain(NEW);
    expect(html).toContain(OLD);
    expect(html.indexOf(NEW)).toBeLessThan(html.indexOf(OLD));
  });

  it("sets the newest quote in the largest type", async () => {
    const html = renderToStaticMarkup(await Words());
    expect(html).toMatch(new RegExp(`class="declarative">${NEW}`));
    expect(html).toMatch(new RegExp(`class="heading">${OLD}`));
  });

  it("links each quote to the sprint's decisions", async () => {
    const html = renderToStaticMarkup(await Words());
    expect(html.match(/href="\/app\/decisions"/g)?.length).toBe(2);
  });

  it("says so when no words are on the record", async () => {
    getResearch.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Words());
    expect(html).toContain("No words on the record yet.");
  });
});
