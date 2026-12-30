import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/newest (PM-3-3): every roadmap item, newest first, the newest set in the
// largest type, and items not yet shipped marked as planned. The roadmap is mocked.

vi.mock("@/lib/spine", () => ({
  getRoadmapItems: async () => [
    { id: "R-0001", title: "Old shipped page", description: null, department: "Growth", sprint_planned: 1, route: "/app/glance", state: "shipped", state_sprint: 1 },
    { id: "R-0003", title: "Newest page", description: null, department: "Growth", sprint_planned: 3, route: "/app/start", state: "shipped", state_sprint: 3 },
    { id: "R-0002", title: "Middle page", description: null, department: "Growth", sprint_planned: 2, route: null, state: "planned", state_sprint: 2 },
  ],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
}));

import Newest from "../app/app/newest/page";

describe("/app/newest", () => {
  it("lists roadmap items from newest to oldest, each with its id, title and link", async () => {
    const html = renderToStaticMarkup(await Newest());
    const newest = html.indexOf("Newest page");
    const middle = html.indexOf("Middle page");
    const oldest = html.indexOf("Old shipped page");
    expect(newest).toBeGreaterThan(-1);
    expect(newest).toBeLessThan(middle);
    expect(middle).toBeLessThan(oldest);
    expect(html).toContain("R-0001");
    expect(html).toContain('href="/app/glance"');
  });

  it("sets the newest item in the larger heading style", async () => {
    const html = renderToStaticMarkup(await Newest());
    const heading = html.slice(0, html.indexOf("Newest page"));
    expect(heading.lastIndexOf('class="hero"')).toBeGreaterThan(-1);
    expect(html.slice(html.indexOf("Middle page") - 80, html.indexOf("Middle page"))).not.toContain("hero");
  });

  it("marks items not yet shipped as planned, and shipped items as shipped", async () => {
    const html = renderToStaticMarkup(await Newest());
    expect(html).toContain("Planned");
    expect(html).toContain("Shipped");
  });
});
