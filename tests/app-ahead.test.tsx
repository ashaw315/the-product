import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/ahead (PM-1-19): planned items on one side, built items on the other,
// grouped as not yet built, built recently and earlier, each with its status,
// linking to the full roadmap.

const getRoadmapItems = vi.fn();
vi.mock("@/lib/spine", () => ({ getRoadmapItems: () => getRoadmapItems() }));

import Ahead from "../app/app/ahead/page";

const item = (id: string, title: string, state: string, state_sprint: number) => ({
  id,
  title,
  description: null,
  department: "Essence",
  sprint_planned: state_sprint,
  route: "/app",
  state,
  state_sprint,
});

describe("/app/ahead", () => {
  beforeEach(() => {
    getRoadmapItems.mockResolvedValue([
      item("R-1", "Search the roadmap", "planned", 5),
      item("R-2", "Carry the cuts page", "carried", 4),
      item("R-3", "Open the release list", "shipped", 4),
      item("R-4", "Show the first run", "shipped", 1),
    ]);
  });

  it("groups items as not yet built, built recently and earlier", async () => {
    const html = renderToStaticMarkup(await Ahead());
    expect(html).toContain("Not yet built");
    expect(html).toContain("Built recently");
    expect(html).toContain("Earlier");
    expect(html.indexOf("Search the roadmap")).toBeLessThan(html.indexOf("Open the release list"));
    expect(html.indexOf("Open the release list")).toBeLessThan(html.indexOf("Show the first run"));
  });

  it("shows each item's title and its status", async () => {
    const html = renderToStaticMarkup(await Ahead());
    expect(html).toContain("Carry the cuts page");
    expect(html).toContain(">Planned<");
    expect(html).toContain(">Shipped<");
  });

  it("links to the full roadmap", async () => {
    const html = renderToStaticMarkup(await Ahead());
    expect(html).toContain('href="/roadmap"');
  });

  it("marks only work under way or done in the latest sprint as this sprint's, not work set aside", async () => {
    getRoadmapItems.mockResolvedValue([
      item("R-1", "Search the roadmap", "shipped", 5),
      item("R-2", "Carry the cuts page", "carried", 5),
    ]);
    const html = renderToStaticMarkup(await Ahead());
    const row = (title: string) => html.slice(html.indexOf(title), html.indexOf("</article>", html.indexOf(title)) + 10);
    expect(row("Search the roadmap")).toContain("This sprint");
    expect(row("Carry the cuts page")).not.toContain("This sprint");
  });
});

