import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The homepage: a product page. The line in the hero, what the product is and
// the one way in, then the app itself, live, and what it does. The database is
// mocked through lib/spine and the metrics, and the motion toolbox is replaced
// by plain wrappers, so nothing needs a browser.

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
  spine.getRoadmapItems.mockResolvedValue([
    { id: "R-0024", title: "Search the roadmap", description: null, department: "Essence", sprint_planned: 3, route: "/app", state: "planned", state_sprint: 3 },
    { id: "R-0003", title: "Cycle view", description: null, department: "Growth", sprint_planned: 2, route: "/app", state: "shipped", state_sprint: 2 },
  ]);
  spine.getSprintList.mockResolvedValue([
    { number: 3, title: "Find anything" },
    { number: 2, title: "Cycles you can open" },
  ]);
  spine.getReleaseNotes.mockResolvedValue([
    { number: 2, title: "Cycles you can open", department: "Growth", shipped_at: "2026-12-08T17:38:00Z", release_notes: null },
  ]);
  spine.getSpec.mockResolvedValue({ number: 3, tickets: [{ id: "PM-3-1", title: "Search box on the roadmap", priority: "P0", estimate: "M", kind: null }] });
});

describe("the homepage", () => {
  it("holds the line in the hero, says what the product is and offers one way in", async () => {
    const html = await render();
    expect(html).toContain('data-element="home.line"');
    expect(html).toContain(`aria-label="${LINE_BREAK.join(" ")}"`);
    expect(html).toContain("The planning tool for product teams.");
    expect(html).toContain('href="/app"');
    expect(html).toContain("Open the app");
    expect(html).toContain("Free during beta.");
  });

  it("shows the app itself, live, on the company's own plans", async () => {
    const html = await render();
    expect(html).toContain('data-element="home.preview"');
    expect(html).toContain("Search the roadmap");
    expect(html).toContain("Cycles you can open");
    expect(html).toContain("Search box on the roadmap");
  });

  it("shows no internal figures, votes or explainers", async () => {
    const html = await render();
    expect(html).not.toMatch(/Checks passing|People on the team|Was this clear|Deprecated|data-action="main"/);
    expect(html).not.toMatch(/glossary|reading order|first visit/i);
  });

  it("still renders when the database can't be read", async () => {
    spine.getRoadmapItems.mockRejectedValue(new Error("down"));
    spine.getSprintList.mockRejectedValue(new Error("down"));
    spine.getReleaseNotes.mockRejectedValue(new Error("down"));
    getSprintCount.mockRejectedValue(new Error("down"));
    const html = await render();
    expect(html).toContain("The roadmap is empty");
    expect(html).toContain("No releases yet");
  });
});
