import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/whats-new (PM-2-14): Sprint 1's tickets, shipped or carried forward, with
// the carried Plain answers ticket shown as built this sprint and never as
// shipped. The record is mocked.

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
              { id: "PM-1-15", title: "Show every update", priority: "P1", estimate: "S", kind: null },
              { id: "PM-1-16", title: "Plain answers", priority: "P0", estimate: "S", kind: null },
            ],
          }
        : { number: 2, tickets: [{ id: "PM-2-1", title: "Plain answers", priority: "P0", estimate: "S", kind: null }] },
    );
    spine.getRoadmapItems.mockResolvedValue([
      { id: "PM-1-15", title: "Show every update", description: null, department: "Essence", sprint_planned: 1, route: "/app/updates", state: "shipped", state_sprint: 1 },
      { id: "PM-1-16", title: "Plain answers", description: null, department: "Essence", sprint_planned: 1, route: "/app/answers", state: "carried", state_sprint: 2 },
    ]);
  });

  it("lists Sprint 1's tickets as shipped or carried forward", async () => {
    const html = renderToStaticMarkup(await WhatsNew());
    expect(html).toContain("Shipped · 1");
    expect(html).toContain("Carried forward · 1");
    expect(html).toContain("Show every update");
  });

  it("shows Plain answers as carried forward and built this sprint", async () => {
    const html = renderToStaticMarkup(await WhatsNew());
    const carried = html.slice(html.indexOf('data-element="whats-new.carried"'));
    expect(carried).toContain("Plain answers");
    expect(carried).toContain("Built this sprint.");
  });

  it("does not describe the carried ticket as shipped", async () => {
    const html = renderToStaticMarkup(await WhatsNew());
    const shipped = html.slice(html.indexOf('data-element="whats-new.shipped"'), html.indexOf('data-element="whats-new.carried"'));
    expect(shipped).not.toContain("Plain answers");
  });
});
