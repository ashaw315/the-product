import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// The app: the company's own workspace, with a view for the roadmap, the
// cycles, each cycle's issues and the releases. The database is mocked
// through lib/spine.

const spine = {
  getRoadmapItems: vi.fn(),
  getSprintList: vi.fn(),
  getReleaseNotes: vi.fn(),
  getSpec: vi.fn(),
};
vi.mock("@/lib/spine", () => ({
  getRoadmapItems: () => spine.getRoadmapItems(),
  getSprintList: () => spine.getSprintList(),
  getReleaseNotes: () => spine.getReleaseNotes(),
  getSpec: (n: number) => spine.getSpec(n),
}));

import App from "../app/app/page";
import { viewOf } from "../app/components/Workspace";

const render = async (params: Record<string, string> = {}) =>
  renderToStaticMarkup(await App({ searchParams: Promise.resolve(params) }));

beforeEach(() => {
  spine.getRoadmapItems.mockResolvedValue([
    { id: "R-0024", title: "Search the roadmap", description: null, department: "Essence", sprint_planned: 3, route: "/app", state: "planned", state_sprint: 3 },
    { id: "R-0010", title: "Cycle view", description: null, department: "Growth", sprint_planned: 2, route: "/app", state: "carried", state_sprint: 3 },
    { id: "R-0003", title: "Release list", description: null, department: "Brand", sprint_planned: 2, route: "/app", state: "shipped", state_sprint: 2 },
  ]);
  spine.getSprintList.mockResolvedValue([
    { number: 3, title: "Find anything" },
    { number: 2, title: "Cycles you can open" },
  ]);
  spine.getReleaseNotes.mockResolvedValue([
    { number: 2, title: "Cycles you can open", department: "Growth", shipped_at: "2026-12-08T17:38:00Z", release_notes: "The release list shipped on the homepage." },
  ]);
  spine.getSpec.mockImplementation(async (n: number) => ({
    number: n,
    tickets: [
      { id: `PM-${n}-10`, title: "Second issue", priority: "P1", estimate: "S", kind: null },
      { id: `PM-${n}-2`, title: "First issue", priority: "P0", estimate: "M", kind: "update" },
    ],
  }));
});

describe("the app", () => {
  it("opens on the roadmap, as a board of planned, in progress and shipped", async () => {
    const html = await render();
    expect(html).toContain('data-element="app.workspace"');
    expect(html).toContain('data-element="app.roadmap"');
    for (const col of ["Planned", "In progress", "Shipped"]) expect(html).toContain(`aria-label="${col}"`);
    expect(html.indexOf("Search the roadmap")).toBeLessThan(html.indexOf("Cycle view"));
    expect(html.indexOf("Cycle view")).toBeLessThan(html.indexOf("Release list"));
    expect(html).toMatch(/href="\/app\?view=roadmap"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/app\?view=roadmap"/);
  });

  it("lists the cycles, newest first, with what each shipped", async () => {
    const html = await render({ view: "cycles" });
    expect(html).toContain('data-element="app.cycles"');
    expect(html.indexOf("Find anything")).toBeLessThan(html.indexOf("Cycles you can open"));
    expect(html).toContain("In progress");
    expect(html).toContain("Shipped December 8, 2026");
  });

  it("lists a cycle's issues in plan order, the latest cycle first", async () => {
    const html = await render({ view: "issues" });
    expect(spine.getSpec).toHaveBeenCalledWith(3);
    expect(html.indexOf("First issue")).toBeLessThan(html.indexOf("Second issue"));
    expect(html).toContain("Urgent");
    await render({ view: "issues", cycle: "2" });
    expect(spine.getSpec).toHaveBeenLastCalledWith(2);
  });

  it("lists the releases with their notes in plain words", async () => {
    const html = await render({ view: "releases" });
    expect(html).toContain('data-element="app.releases"');
    expect(html).toContain("The release list shipped on the homepage.");
  });

  it("falls back to the roadmap for an unknown view, and stays up without the database", async () => {
    expect(viewOf("nonsense")).toBe("roadmap");
    spine.getRoadmapItems.mockRejectedValue(new Error("down"));
    spine.getSprintList.mockRejectedValue(new Error("down"));
    spine.getReleaseNotes.mockRejectedValue(new Error("down"));
    const html = await render({ view: "cycles" });
    expect(html).toContain("No cycles yet");
  });
});
