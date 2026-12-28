import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/carried (PM-3-9): each carried item with its sprint, title and state; the
// sentence that carried work is not thrown away; a link where the item has a page.
// The roadmap is mocked.

vi.mock("@/lib/spine", () => ({
  getRoadmapItems: async () => [
    { id: "R-0010", title: "Plain answers", description: null, department: "Essence", sprint_planned: 2, route: "/app/answers", state: "carried", state_sprint: 3 },
    { id: "R-0011", title: "Quiet launch", description: null, department: "Growth", sprint_planned: 2, route: "/app/start", state: "shipped", state_sprint: 3 },
    { id: "R-0012", title: "Built on time", description: null, department: "Growth", sprint_planned: 3, route: null, state: "built", state_sprint: 3 },
  ],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
}));

import Page from "../app/app/carried/page";
import { carriedItems, carriedStatus } from "../app/components/carried";

describe("/app/carried", () => {
  it("lists carried tickets with their sprint, title and state, and the Plain answers ticket", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Plain answers");
    expect(html).toContain("Moved again");
    expect(html).toContain("Shipped");
    expect(html).toContain("Sprint 2");
    expect(html).not.toContain("Built on time");
  });

  it("says in one sentence that carried work is not thrown away", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Carried work is not thrown away.");
  });

  it("links each carried ticket to its page when it has one", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain('href="/app/answers"');
    expect(html).toContain('data-element="carried.item-R-0010"');
  });

  it("gives each item its state", () => {
    const items = [
      { id: "a", title: "x", description: null, department: null, sprint_planned: 1, route: null, state: "shipped", state_sprint: 2 },
      { id: "b", title: "y", description: null, department: null, sprint_planned: 1, route: null, state: "carried", state_sprint: 2 },
      { id: "c", title: "z", description: null, department: null, sprint_planned: 1, route: null, state: "planned", state_sprint: 1 },
    ];
    expect(items.map(carriedStatus)).toEqual(["Shipped", "Moved again", "Waiting"]);
    expect(carriedItems(items).map((i) => i.id)).toEqual(["a", "b"]);
  });
});
