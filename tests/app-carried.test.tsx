import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/carried (PM-2-15): each carried ticket with its sprint, its title, its
// state and a link to its page where it has one. Carried work is not thrown
// away. The record is mocked.

const spine = { getCarriedItems: vi.fn(), getRoadmapItems: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getCarriedItems: () => spine.getCarriedItems(),
  getRoadmapItems: () => spine.getRoadmapItems(),
}));

import Carried from "../app/app/carried/page";

describe("/app/carried", () => {
  beforeEach(() => {
    spine.getCarriedItems.mockResolvedValue([{ sprint_number: 1, title: "Plain answers", department: "Essence" }]);
    spine.getRoadmapItems.mockResolvedValue([
      { id: "PM-1-16", title: "Plain answers", description: null, department: "Essence", sprint_planned: 1, route: "/app/answers", state: "carried", state_sprint: 2 },
    ]);
  });

  it("lists each carried ticket with its sprint, title and current state", async () => {
    const html = renderToStaticMarkup(await Carried());
    expect(html).toContain("Sprint 1");
    expect(html).toContain("Plain answers");
    expect(html).toContain("Carried</span>");
  });

  it("says in one sentence that carried work is not thrown away", async () => {
    const html = renderToStaticMarkup(await Carried());
    expect(html).toContain("Carried work is not thrown away.");
  });

  it("links each ticket to its page when it has one", async () => {
    const html = renderToStaticMarkup(await Carried());
    expect(html).toContain('href="/app/answers"');
  });

  it("contains the Plain answers ticket", async () => {
    const html = renderToStaticMarkup(await Carried());
    expect(html).toContain('data-element="carried.item-1"');
    expect(html).toContain("Plain answers");
  });
});
