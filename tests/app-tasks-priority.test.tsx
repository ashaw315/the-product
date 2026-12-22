import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/tasks/priority (PM-1-10): tickets grouped under P0, P1 and P2, each with
// its size, and shipped or carried marked by words as well as by place, read
// from the roadmap rather than from whether the sprint shipped.

const spine = { getRuns: vi.fn(), getSpec: vi.fn(), getRoadmapItems: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRuns: () => spine.getRuns(),
  getSpec: (n: number) => spine.getSpec(n),
  getRoadmapItems: () => spine.getRoadmapItems(),
}));

import Priority from "../app/app/tasks/priority/page";

describe("/app/tasks/priority", () => {
  beforeEach(() => {
    spine.getRuns.mockResolvedValue([
      { number: 2, shipped_at: null },
      { number: 1, shipped_at: "2026-12-07T00:00:00Z" },
    ]);
    spine.getSpec.mockImplementation(async (n: number) =>
      n === 2
        ? { tickets: [{ id: "PM-2-1", title: "Search the roadmap", priority: "P1", estimate: "M", kind: null }, { id: "PM-2-2", title: "Tidy the footer", priority: "P2", estimate: "S", kind: null }] }
        : { tickets: [{ id: "PM-1-1", title: "Say it in one line", priority: "P1", estimate: "S", kind: null }] },
    );
    spine.getRoadmapItems.mockResolvedValue([]);
  });

  it("groups tickets under P1 and P2 headings", async () => {
    const html = renderToStaticMarkup(await Priority());
    expect(html.indexOf("High · P1")).toBeLessThan(html.indexOf("Normal · P2"));
    expect(html.indexOf("Search the roadmap")).toBeLessThan(html.indexOf("Normal · P2"));
    expect(html.indexOf("Tidy the footer")).toBeGreaterThan(html.indexOf("Normal · P2"));
  });

  it("shows each ticket's size", async () => {
    const html = renderToStaticMarkup(await Priority());
    expect(html).toContain(">M<");
    expect(html).toContain(">S<");
  });

  it("marks shipped and carried or planned tickets with words", async () => {
    const html = renderToStaticMarkup(await Priority());
    expect(html).toContain("Sprint 1 · Shipped");
    expect(html).toContain("Sprint 2 · Planned");
  });

  it("lists urgent tickets first and marks a feature set aside in a shipped sprint as carried", async () => {
    spine.getRuns.mockResolvedValue([{ number: 2, shipped_at: "2026-12-22T00:00:00Z" }]);
    spine.getSpec.mockResolvedValue({
      tickets: [
        { id: "PM-2-1", title: "Plain answers", priority: "P0", estimate: "S", kind: "feature", roadmap_id: "R-0015" },
        { id: "PM-2-4", title: "Open first", priority: "P1", estimate: "M", kind: "feature", roadmap_id: "R-0022" },
      ],
    });
    spine.getRoadmapItems.mockResolvedValue([
      { id: "R-0015", title: "Plain answers", description: null, department: "Essence", sprint_planned: 1, route: "/app/answers", state: "shipped", state_sprint: 2 },
      { id: "R-0022", title: "Open first", description: null, department: "Growth", sprint_planned: 2, route: "/app/open-first", state: "carried", state_sprint: 2 },
    ]);
    const html = renderToStaticMarkup(await Priority());
    expect(html.indexOf("Urgent · P0")).toBeLessThan(html.indexOf("High · P1"));
    expect(html.indexOf("Plain answers")).toBeLessThan(html.indexOf("High · P1"));
    expect(html).toContain("Sprint 2 · Shipped");
    expect(html).toContain("Sprint 2 · Carried");
  });
});
