import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/stages (PM-1-18): four stages in order, one line each, and the current
// stage marked with words, not colour alone.

const spine = { getRuns: vi.fn(), getRoadmapItems: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRuns: () => spine.getRuns(),
  getRoadmapItems: () => spine.getRoadmapItems(),
}));

import Stages from "../app/app/stages/page";

describe("/app/stages", () => {
  beforeEach(() => {
    spine.getRoadmapItems.mockResolvedValue([]);
    spine.getRuns.mockResolvedValue([
      { number: 3, title: "Find anything", department: "Essence", lead: null, planned_at: null, built_at: null, shipped_at: null, researched: true, tasks: 2, release_notes: null },
    ]);
  });

  it("shows the four stages in order, one line each", async () => {
    const html = renderToStaticMarkup(await Stages());
    const order = ["Research", "Plan", "Build", "Ship"].map((s) => html.indexOf(`>${s}</h3>`));
    expect(order.every((i) => i > 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toContain("Reads what the users said and what they used.");
  });

  it("marks the current stage in words", async () => {
    const html = renderToStaticMarkup(await Stages());
    expect(html.match(/>Now</g)?.length).toBe(1);
    // Research is done and Plan is done, so Build is where the sprint stands.
    expect(html.indexOf(">Now<")).toBeGreaterThan(html.indexOf(">Build</h3>"));
    expect(html.indexOf(">Now<")).toBeLessThan(html.indexOf(">Ship</h3>"));
  });

  it("has one heading", async () => {
    const html = renderToStaticMarkup(await Stages());
    expect(html.match(/<h1/g)?.length).toBe(1);
  });
});
