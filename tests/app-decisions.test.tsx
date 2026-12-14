import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/decisions (PM-1-8): every decision with its sprint, its department and
// its reasoning, newest first; one line when none is on record.

const spine = { getRoadmap: vi.fn(), getRuns: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRoadmap: () => spine.getRoadmap(),
  getRuns: () => spine.getRuns(),
}));

import Decisions from "../app/app/decisions/page";

describe("/app/decisions", () => {
  beforeEach(() => {
    spine.getRoadmap.mockResolvedValue([
      { number: 1, title: "First", vision: "Founders get a team that ships.", shipped: true },
      { number: 2, title: "Find anything", vision: "Every decision is one search away.", shipped: false },
    ]);
    spine.getRuns.mockResolvedValue([
      { number: 1, department: "Essence", shipped_at: "2026-12-07T00:00:00Z" },
      { number: 2, department: "Growth", shipped_at: null },
    ]);
  });

  it("shows each decision with its sprint, department and reasoning", async () => {
    const html = renderToStaticMarkup(await Decisions());
    expect(html).toContain("Find anything");
    expect(html).toContain("Every decision is one search away.");
    expect(html).toContain("Sprint 2");
    expect(html).toContain("Growth");
    expect(html).toContain("Essence");
  });

  it("orders the decisions newest first", async () => {
    const html = renderToStaticMarkup(await Decisions());
    expect(html.indexOf("Find anything")).toBeLessThan(html.indexOf("First"));
  });

  it("says so in one line when none is on record", async () => {
    spine.getRoadmap.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Decisions());
    expect(html).toContain("No decisions on record yet.");
  });
});
