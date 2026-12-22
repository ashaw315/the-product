import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The homepage: a product page. The line in the hero, what the product is and
// the one way in, then this week's run, live, and how it works. The database is
// mocked through lib/spine and the metrics, and the motion toolbox is replaced
// by plain wrappers, so nothing needs a browser.

const spine = {
  getRoadmapItems: vi.fn(),
  getRuns: vi.fn(),
  getSpec: vi.fn(),
  getCampaigns: vi.fn(),
};
vi.mock("@/lib/spine", () => ({
  getRoadmapItems: () => spine.getRoadmapItems(),
  getRuns: () => spine.getRuns(),
  getSpec: (n: number) => spine.getSpec(n),
  getCampaigns: () => spine.getCampaigns(),
}));
const getSprintCount = vi.fn<() => Promise<number>>();
vi.mock("@/lib/product-metrics", () => ({ getSprintCount: () => getSprintCount() }));
vi.mock("../design/motion", () => {
  function Pass({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }
  function Scene({ children, className }: { children?: ReactNode; className?: string }) {
    return <section className={className}>{children}</section>;
  }
  return { MotionRoot: Pass, useMotion: () => ({}), Scene, Pin: Pass, Layer: Pass, Reveal: Pass, SplitText: Pass, ScrollColor: Pass };
});

import Home from "../app/page";
import { LINE_BREAK } from "../design/eras";

const render = async () => renderToStaticMarkup(await Home());

beforeEach(() => {
  getSprintCount.mockResolvedValue(2);
  spine.getCampaigns.mockResolvedValue([]);
  spine.getRoadmapItems.mockResolvedValue([
    { id: "R-0024", title: "Search the roadmap", description: null, department: "Essence", sprint_planned: 3, route: "/app", state: "planned", state_sprint: 3 },
    { id: "R-0003", title: "Release list", description: null, department: "Growth", sprint_planned: 2, route: "/app", state: "shipped", state_sprint: 2 },
  ]);
  spine.getRuns.mockResolvedValue([
    { number: 3, title: "Find anything", department: "Essence", lead: null, planned_at: "2026-12-14T09:00:00Z", built_at: null, shipped_at: null, researched: true, tasks: 1, release_notes: null },
    { number: 2, title: "Sprints you can open", department: "Growth", lead: null, planned_at: "2026-12-08T16:28:00Z", built_at: "2026-12-08T16:47:00Z", shipped_at: "2026-12-08T17:38:00Z", researched: true, tasks: 3, release_notes: null },
  ]);
  spine.getSpec.mockResolvedValue({ number: 3, tickets: [{ id: "PM-3-1", title: "Search box on the roadmap", priority: "P0", estimate: "M", kind: null }] });
});

describe("the homepage", () => {
  it("holds the line in the hero, says what the product is and offers one way in", async () => {
    const html = await render();
    expect(html).toContain('data-element="home.line"');
    expect(html).toContain(`aria-label="${LINE_BREAK.join(" ")}"`);
    expect(html).toContain("Built for founders building alone. The product is the team you do not have to hire");
    expect(html).toContain('data-element="home.customer"');
    expect(html).toContain("For founders building alone.");
    expect(html).toContain('href="/app"');
    expect(html).toContain("Open the app");
    expect(html).toContain("Free during beta.");
  });

  it("shows this week's run, live, then its sprints and tasks", async () => {
    const html = await render();
    expect(html).toContain('data-element="home.preview"');
    expect(html).toContain("The product · This week");
    expect(html).toContain("Planned 1 task, led by Essence.");
    expect(html).toContain("Sprints you can open");
    expect(html).toContain("Search box on the roadmap");
    expect(html).not.toMatch(/class="board/);
  });

  it("shows no internal figures, votes or explainers", async () => {
    const html = await render();
    expect(html).not.toMatch(/Checks passing|People on the team|Was this clear|Deprecated(?! in Sprint \d)|data-action="main"/);
    expect(html).not.toMatch(/glossary|reading order|first visit/i);
  });

  it("leads the hero with the category Brand named for the era, and plain beta words before the first", async () => {
    expect(await render()).toContain("Open beta · Free to use");
    spine.getCampaigns.mockResolvedValue([
      { era: 1, sprint_number: 1, category: "autonomous product teams", category_reason: "", headline: "", line: "", placement: "Platform", url: "", created_at: "" },
    ]);
    const html = await render();
    expect(html).toContain("Autonomous product teams · Open beta");
    expect(html).toContain('data-element="home.eyebrow"');
  });

  it("still renders when the database can't be read", async () => {
    spine.getCampaigns.mockRejectedValue(new Error("down"));
    spine.getRoadmapItems.mockRejectedValue(new Error("down"));
    spine.getRuns.mockRejectedValue(new Error("down"));
    getSprintCount.mockRejectedValue(new Error("down"));
    const html = await render();
    expect(html).toContain("No run yet");
    expect(html).toContain("No releases yet");
  });
});
