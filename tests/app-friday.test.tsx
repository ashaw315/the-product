import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/friday (PM-1-12): exactly three blocks, shipped, carried and next, each
// listing ticket titles only, on one screen at a desktop width.

const spine = { getRoadmapItems: vi.fn(), getRuns: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRoadmapItems: () => spine.getRoadmapItems(),
  getRuns: () => spine.getRuns(),
}));

import Friday from "../app/app/friday/page";

const item = (id: string, title: string, state: string, state_sprint: number, sprint_planned: number) => ({
  id,
  title,
  description: "A longer description that must not appear on the Friday read.",
  department: "Essence",
  sprint_planned,
  route: "/app",
  state,
  state_sprint,
});

describe("/app/friday", () => {
  beforeEach(() => {
    spine.getRuns.mockResolvedValue([{ number: 3, department: "Essence", shipped_at: null }]);
    spine.getRoadmapItems.mockResolvedValue([
      item("R-1", "Search the roadmap", "shipped", 3, 2),
      item("R-2", "Carry over the cuts page", "carried", 3, 2),
      item("R-3", "Explain the checks", "planned", 3, 3),
    ]);
  });

  it("has exactly three blocks: shipped, carried and next", async () => {
    const html = renderToStaticMarkup(await Friday());
    expect(html.match(/class="card"/g)?.length).toBe(3);
    expect(html).toContain(">Shipped<");
    expect(html).toContain(">Carried<");
    expect(html).toContain(">Next<");
  });

  it("lists ticket titles only in each block", async () => {
    const html = renderToStaticMarkup(await Friday());
    expect(html).toContain("Search the roadmap");
    expect(html).toContain("Carry over the cuts page");
    expect(html).toContain("Explain the checks");
    expect(html).not.toContain("A longer description");
  });

  it("says each empty block in one line", async () => {
    spine.getRoadmapItems.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Friday());
    expect(html).toContain("Nothing shipped yet.");
  });
});
