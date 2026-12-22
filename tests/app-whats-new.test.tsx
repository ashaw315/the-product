import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/whats-new (PM-2-14): Sprint 1's tickets, shipped or carried forward, with
// the carried Plain answers ticket shown as shipped in a later sprint and never
// as shipped in this one. Tickets reach the roadmap by their roadmap id, as in
// the real record. The record is mocked.

const spine = {
  getReleaseNotes: vi.fn(),
  getRoadmapItems: vi.fn(),
  getSpec: vi.fn(),
};
vi.mock("@/lib/spine", () => ({
  getReleaseNotes: () => spine.getReleaseNotes(),
  getRoadmapItems: () => spine.getRoadmapItems(),
  getSpec: (n: number) => spine.getSpec(n),
}));

import WhatsNew from "../app/app/whats-new/page";

describe("/app/whats-new", () => {
  beforeEach(() => {
    spine.getReleaseNotes.mockResolvedValue([{ number: 1 }]);
    spine.getSpec.mockImplementation(async (n: number) =>
      n === 1
        ? {
            number: 1,
            tickets: [
              { id: "PM-1-15", title: "Show every update", priority: "P1", estimate: "S", kind: "feature", roadmap_id: "R-0014" },
              { id: "PM-1-16", title: "Plain answers", priority: "P0", estimate: "S", kind: "feature", roadmap_id: "R-0015" },
            ],
          }
        : { number: 2, tickets: [{ id: "PM-2-1", title: "Plain answers", priority: "P0", estimate: "S", kind: "feature", roadmap_id: "R-0015" }] },
    );
    spine.getRoadmapItems.mockResolvedValue([
      { id: "R-0014", title: "Show every update", description: null, department: "Essence", sprint_planned: 1, route: "/app/updates", state: "shipped", state_sprint: 1 },
      { id: "R-0015", title: "Plain answers", description: null, department: "Essence", sprint_planned: 1, route: "/app/answers", state: "shipped", state_sprint: 2 },
    ]);
  });

  it("lists Sprint 1's tickets as shipped or carried forward", async () => {
    const html = renderToStaticMarkup(await WhatsNew());
    expect(html).toContain("Shipped · 1");
    expect(html).toContain("Carried forward · 1");
    expect(html).toContain("Show every update");
  });

  it("shows Plain answers as carried forward and shipped in the next sprint", async () => {
    const html = renderToStaticMarkup(await WhatsNew());
    const carried = html.slice(html.indexOf('data-element="whats-new.carried"'));
    expect(carried).toContain("Plain answers");
    expect(carried).toContain("Shipped in Sprint 2.");
  });

  it("counts the latest sprint's shipped features and its update from the roadmap", async () => {
    spine.getReleaseNotes.mockResolvedValue([{ number: 2 }]);
    spine.getSpec.mockResolvedValue({
      number: 2,
      tickets: [
        { id: "PM-2-1", title: "Plain answers", priority: "P0", estimate: "S", kind: "feature", roadmap_id: "R-0015" },
        { id: "PM-2-2", title: "Say who it is for", priority: "P0", estimate: "S", kind: "update", roadmap_id: null },
        { id: "PM-2-3", title: "Open first", priority: "P1", estimate: "M", kind: "feature", roadmap_id: "R-0022" },
      ],
    });
    spine.getRoadmapItems.mockResolvedValue([
      { id: "R-0015", title: "Plain answers", description: null, department: "Essence", sprint_planned: 1, route: "/app/answers", state: "shipped", state_sprint: 2 },
      { id: "R-0022", title: "Open first", description: null, department: "Growth", sprint_planned: 2, route: "/app/open-first", state: "carried", state_sprint: 2 },
    ]);
    const html = renderToStaticMarkup(await WhatsNew());
    expect(html).toContain("Shipped · 2");
    expect(html).toContain("Carried forward · 1");
  });

  it("does not describe the carried ticket as shipped", async () => {
    const html = renderToStaticMarkup(await WhatsNew());
    const shipped = html.slice(html.indexOf('data-element="whats-new.shipped"'), html.indexOf('data-element="whats-new.carried"'));
    expect(shipped).not.toContain("Plain answers");
  });
});
