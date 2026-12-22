import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/newest (PM-2-5): every roadmap item, newest first, each with its id,
// title and link. The newest is in the largest type; planned work is marked
// planned, not shipped. The roadmap is mocked.

const getRoadmapItems = vi.fn();
vi.mock("@/lib/spine", () => ({ getRoadmapItems: () => getRoadmapItems() }));

import Newest from "../app/app/newest/page";

const ITEMS = [
  { id: "PM-1-2", title: "Older feature", description: null, department: "Essence", sprint_planned: 1, route: "/app/glance", state: "shipped", state_sprint: 1 },
  { id: "PM-2-1", title: "Plain answers", description: null, department: "Essence", sprint_planned: 2, route: "/app/answers", state: "shipped", state_sprint: 2 },
  { id: "PM-2-9", title: "Share this page", description: null, department: "Growth", sprint_planned: 2, route: "/app/share", state: "planned", state_sprint: 2 },
];

describe("/app/newest", () => {
  beforeEach(() => {
    getRoadmapItems.mockResolvedValue(ITEMS);
  });

  it("lists every item from newest to oldest, each with its id, title and link", async () => {
    const html = renderToStaticMarkup(await Newest());
    const first = html.indexOf("Share this page");
    const second = html.indexOf("Plain answers");
    const third = html.indexOf("Older feature");
    expect(first).toBeGreaterThan(-1);
    expect(first).toBeLessThan(second);
    expect(second).toBeLessThan(third);
    expect(html).toContain("PM-2-9");
    expect(html).toContain('href="/app/share"');
  });

  it("sets the newest item in the largest type", async () => {
    const html = renderToStaticMarkup(await Newest());
    expect(html).toMatch(/class="declarative">Share this page/);
    expect(html).toMatch(/class="heading">Plain answers/);
  });

  it("marks planned work as planned, not shipped", async () => {
    const html = renderToStaticMarkup(await Newest());
    const planned = html.slice(html.indexOf('data-element="newest.item-1"'), html.indexOf('data-element="newest.item-2"'));
    expect(planned).toContain("Planned");
    expect(planned).not.toContain("Shipped");
    expect(html.slice(html.indexOf('data-element="newest.item-2"'))).toContain("Shipped");
  });
});
