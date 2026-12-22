import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/reuse/scoreboard (PM-2-10): each feature of the latest sprint (planned,
// built or shipped in it; never one set aside) with the existing
// route it builds on, a sentence counting how many extended a page, and a link
// to the reuse check. The roadmap is mocked.

const getRoadmapItems = vi.fn();
vi.mock("@/lib/spine", () => ({ getRoadmapItems: () => getRoadmapItems() }));

import Scoreboard from "../app/app/reuse/scoreboard/page";
import { extensionsOf } from "../app/components/scoreboard";

const ITEMS = [
  { id: "PM-1-9", title: "Last sprint", description: "Lives at /app/old; builds on /app/glance.", department: "Essence", sprint_planned: 1, route: "/app/old", state: "shipped", state_sprint: 1 },
  { id: "PM-2-1", title: "Plain answers", description: "Lives at /app/answers; builds on /app.", department: "Essence", sprint_planned: 2, route: "/app/answers", state: "planned", state_sprint: 2 },
  { id: "PM-2-4", title: "Open first", description: "Lives at /app/open-first.", department: "Growth", sprint_planned: 2, route: "/app/open-first", state: "planned", state_sprint: 2 },
  { id: "PM-2-6", title: "Most pressed", description: "Lives at /app/pressed; builds on /app/numbers.", department: "Essence", sprint_planned: 2, route: "/app/pressed", state: "planned", state_sprint: 2 },
];

describe("/app/reuse/scoreboard", () => {
  beforeEach(() => {
    getRoadmapItems.mockResolvedValue(ITEMS);
  });

  it("lists each feature of this sprint with the route it builds on", async () => {
    const html = renderToStaticMarkup(await Scoreboard());
    expect(html).toContain("Plain answers");
    expect(html).toContain("Most pressed");
    expect(html).toContain("Open first");
    expect(html).not.toContain("Last sprint");
    expect(html).toContain('href="/app"');
    expect(html).toContain('href="/app/numbers"');
  });

  it("gives every row a route", () => {
    const { rows } = extensionsOf(ITEMS as never);
    expect(rows).toHaveLength(3);
    for (const r of rows) expect(r.route).toMatch(/^\/app/);
  });

  it("counts how many features extended an existing page", async () => {
    const html = renderToStaticMarkup(await Scoreboard());
    expect(html).toContain("2 of 3 new features extended a page that already existed.");
  });

  it("links back to the reuse check", async () => {
    const html = renderToStaticMarkup(await Scoreboard());
    expect(html).toContain('href="/app/reuse"');
  });

  it("links a planned feature's route only once it has a page", async () => {
    const html = renderToStaticMarkup(await Scoreboard());
    expect(html).toContain("/app/open-first");
    expect(html).not.toContain('href="/app/open-first"');
  });

  it("leaves out a feature set aside, and counts one shipped this sprint though planned earlier", async () => {
    getRoadmapItems.mockResolvedValue([
      ...ITEMS,
      { id: "PM-2-9", title: "Carried page", description: "Lives at /app/later.", department: "Growth", sprint_planned: 2, route: "/app/later", state: "carried", state_sprint: 2 },
      { id: "PM-1-16", title: "Shipped late", description: "Lives at /app/late.", department: "Essence", sprint_planned: 1, route: "/app/late", state: "shipped", state_sprint: 2 },
    ]);
    const html = renderToStaticMarkup(await Scoreboard());
    expect(html).not.toContain("Carried page");
    expect(html).not.toContain("/app/later");
    expect(html).toContain('href="/app/late"');
    expect(html).toContain("2 of 4 new features extended a page that already existed.");
  });
});
