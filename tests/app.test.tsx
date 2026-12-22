import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// The app: the product at work, with a view for this week's run, every
// sprint, each sprint's tasks and the releases. The database is mocked
// through lib/spine.

const spine = {
  getRoadmapItems: vi.fn(),
  getRuns: vi.fn(),
  getSpec: vi.fn(),
  getCustomers: vi.fn(),
  getOrg: vi.fn(),
};
vi.mock("@/lib/spine", () => ({
  getRoadmapItems: () => spine.getRoadmapItems(),
  getRuns: () => spine.getRuns(),
  getSpec: (n: number) => spine.getSpec(n),
  getCustomers: () => spine.getCustomers(),
  getOrg: () => spine.getOrg(),
}));

import App from "../app/app/page";
import { viewOf } from "../app/components/Workspace";

const render = async (params: Record<string, string> = {}) =>
  renderToStaticMarkup(await App({ searchParams: Promise.resolve(params) }));

const run = (over: Record<string, unknown>) => ({
  number: 3,
  title: "Find anything",
  department: "Essence",
  lead: "E. Muller",
  planned_at: "2026-12-14T09:00:00Z",
  built_at: null,
  shipped_at: null,
  researched: true,
  tasks: 2,
  release_notes: null,
  ...over,
});

beforeEach(() => {
  spine.getCustomers.mockResolvedValue([]);
  spine.getRoadmapItems.mockResolvedValue([
    { id: "R-0024", title: "Search", description: null, department: "Essence", sprint_planned: 3, route: "/app", state: "planned", state_sprint: 3 },
    { id: "R-0003", title: "Release list", description: null, department: "Brand", sprint_planned: 2, route: "/app", state: "shipped", state_sprint: 2 },
  ]);
  spine.getRuns.mockResolvedValue([
    run({}),
    run({
      number: 2,
      title: "Sprints you can open",
      department: "Growth",
      built_at: "2026-12-08T16:47:00Z",
      shipped_at: "2026-12-08T17:38:00Z",
      release_notes: "The release list shipped on the homepage.",
    }),
  ]);
  spine.getSpec.mockImplementation(async (n: number) => ({
    number: n,
    tickets: [
      { id: `PM-${n}-10`, title: "Second task", priority: "P1", estimate: "S", kind: null },
      { id: `PM-${n}-2`, title: "First task", priority: "P0", estimate: "M", kind: "update" },
    ],
  }));
});

describe("the app", () => {
  it("opens on this week's run, stage by stage, with what is under way now", async () => {
    const html = await render();
    expect(html).toContain('data-element="app.workspace"');
    expect(html).toContain('data-element="app.week"');
    for (const stage of ["Research", "Plan", "Build", "Ship"]) expect(html).toContain(stage);
    expect(html).toContain("Planned 2 tasks, led by Essence.");
    expect(html).toMatch(/<time[^>]*title="December 14, 2026"[^>]*>Dec 14<\/time>/);
    expect(html).toContain("Building the week&#x27;s tasks");
    expect(html).toContain("Now");
    expect(html).toContain("First task");
    expect(html).not.toMatch(/aria-label="Planned"|board/);
    expect(html).toMatch(/href="\/app\?view=week"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/app\?view=week"/);
  });

  it("lists the sprints, newest first, with what each shipped", async () => {
    const html = await render({ view: "sprints" });
    expect(html).toContain('data-element="app.sprints"');
    expect(html.indexOf("Find anything")).toBeLessThan(html.indexOf("Sprints you can open"));
    expect(html).toContain("In progress");
    expect(html).toContain("Shipped December 8, 2026");
  });

  it("lists a sprint's tasks in plan order, the latest sprint first", async () => {
    const html = await render({ view: "tasks" });
    expect(spine.getSpec).toHaveBeenCalledWith(3);
    expect(html.indexOf("First task")).toBeLessThan(html.indexOf("Second task"));
    expect(html).toContain("Urgent");
    await render({ view: "tasks", sprint: "2" });
    expect(spine.getSpec).toHaveBeenLastCalledWith(2);
  });

  it("lists the releases with their notes in plain words", async () => {
    const html = await render({ view: "releases" });
    expect(html).toContain('data-element="app.releases"');
    expect(html).toContain("The release list shipped on the homepage.");
  });

  it("falls back to this week for an unknown view, and stays up without the database", async () => {
    expect(viewOf("nonsense")).toBe("week");
    expect(viewOf("roadmap")).toBe("week");
    spine.getRoadmapItems.mockRejectedValue(new Error("down"));
    spine.getRuns.mockRejectedValue(new Error("down"));
    expect(await render({ view: "sprints" })).toContain("No sprints yet");
    expect(await render()).toContain("No run yet");
  });

  it("opens on its project: the product itself, who it is built for and where it stands", async () => {
    spine.getCustomers.mockResolvedValue([
      { era: 1, sprint_number: 1, set_by: "founding", direction: "founding", segment: "Solo founders", name: "Nadia", role: "r", problem: "p" },
      { era: 2, sprint_number: 5, set_by: "Growth", direction: "widen", segment: "Small agencies", name: "Theo", role: "r", problem: "p" },
    ]);
    const html = await render();
    expect(html).toContain('data-element="app.project"');
    expect(html).toContain("Our flagship project is our own product.");
    expect(html).toContain("Small agencies");
    expect(html).not.toContain("Solo founders");
    expect(html).toContain("Sprint 3, in progress");
    expect(html).toContain("1 shipped");
  });

  it("says what the first run will work on, and for whom, before there is one", async () => {
    spine.getRuns.mockResolvedValue([]);
    const html = await render();
    expect(html).toContain("No run yet");
    expect(html).toContain("Founders building alone");
    expect(html).toContain("Sprint 1 starts Sunday evening");
    expect(html).toContain("None yet");
    expect(html).toContain("researches what founders building alone need, then plans the first sprint of the product for them.");
    spine.getCustomers.mockResolvedValue([
      { era: 1, sprint_number: 1, set_by: "founding", direction: "founding", segment: "Solo founders", name: "Nadia", role: "r", problem: "p" },
    ]);
    expect(await render()).toContain("researches what solo founders need");
  });

  it("still opens when who it is for cannot be read", async () => {
    spine.getCustomers.mockRejectedValue(new Error("no table"));
    const html = await render();
    expect(html).toContain('data-element="app.project"');
    expect(html).toContain("Founders building alone");
  });

  it("shows how many people work on each team, so no team reads as empty", async () => {
    spine.getOrg.mockResolvedValue([
      { name: "A", department: "Essence", title: "t", bio: "b", joined_sprint: 0, leading: false },
      { name: "B", department: "Essence", title: "t", bio: "b", joined_sprint: 0, leading: true },
      { name: "C", department: "Brand", title: "t", bio: "b", joined_sprint: 1, leading: false },
    ]);
    const html = await render();
    const side = html.slice(html.indexOf("workspace-teams"), html.indexOf("</aside>"));
    expect(side).toMatch(/Essence<\/span><span class="mono">2</);
    expect(side).toMatch(/Brand<\/span><span class="mono">1</);
  });
});

