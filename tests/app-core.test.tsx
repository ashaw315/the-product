import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/core (PM-1-2): the sprint's core in one sentence from the record, and
// the tickets that serve it, listed by title only.

const spine = { getRoadmap: vi.fn(), getRuns: vi.fn(), getSpec: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRoadmap: () => spine.getRoadmap(),
  getRuns: () => spine.getRuns(),
  getSpec: (n: number) => spine.getSpec(n),
}));

import Core from "../app/app/core/page";

describe("/app/core", () => {
  beforeEach(() => {
    spine.getRoadmap.mockResolvedValue([
      { number: 2, title: "Find anything", vision: "Founders find any decision in one search.", shipped: false },
      { number: 1, title: "First", vision: "The first sprint.", shipped: true },
    ]);
    spine.getRuns.mockResolvedValue([{ number: 2, department: "Essence", shipped_at: null }]);
    spine.getSpec.mockResolvedValue({
      tickets: [
        { id: "PM-2-1", title: "Search box on the roadmap", priority: "P0", estimate: "M", kind: null },
        { id: "PM-2-2", title: "Results in order", priority: "P1", estimate: "S", kind: null },
      ],
    });
  });

  it("names the sprint's core in one sentence from the record", async () => {
    const html = renderToStaticMarkup(await Core());
    expect(html).toContain("Founders find any decision in one search.");
    expect(html).toContain("Sprint 2");
  });

  it("lists the serving tickets by title and nothing else", async () => {
    const html = renderToStaticMarkup(await Core());
    expect(html).toContain("Search box on the roadmap");
    expect(html).toContain("Results in order");
    expect(html).not.toContain("PM-2-1");
    expect(html).not.toContain(">M<");
  });

  it("says so in one plain line with no sprint on record", async () => {
    spine.getRoadmap.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Core());
    expect(html).toContain("No sprint is on record yet.");
    expect(html).not.toContain("core.tickets");
  });
});
