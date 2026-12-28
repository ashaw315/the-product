import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app (PM-3-12): Brand's update placed over the workspace sidebar, labeled
// Update · Sprint 3 · Brand, with the original sidebar beneath it marked
// Deprecated in Sprint 3. The navigation is unchanged. The record is mocked.

vi.mock("@/lib/spine", () => ({
  getRoadmapItems: async () => [],
  getRuns: async () => [],
  getOrg: async () => [],
  getCustomers: async () => [],
  getSpec: async () => null,
  getRoadmap: async () => [],
}));

import App from "../app/app/page";

const UPDATE =
  "The product is an autonomous product team. This is its workspace: This week, Sprints, Tasks and Releases show the work it does for a founder, every week, with every decision explained.";

describe("/app sidebar update", () => {
  it("places the Brand update over the sidebar, labeled Sprint 3, with the original beneath it", async () => {
    const html = renderToStaticMarkup(await App({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Update · Sprint 3 · Brand");
    expect(html).toContain("Deprecated in Sprint 3");
    const side = html.slice(html.indexOf('data-element="app.side"'));
    expect(side.indexOf("Update · Sprint 3 · Brand")).toBeLessThan(side.indexOf("workspace-name"));
    expect(side.indexOf("Deprecated in Sprint 3")).toBeLessThan(side.indexOf("workspace-name"));
  });

  it("shows the update's words exactly as written", async () => {
    const html = renderToStaticMarkup(await App({ searchParams: Promise.resolve({}) }));
    expect(html).toContain(UPDATE.replace(/'/g, "&#x27;"));
  });

  it("keeps the navigation links unchanged", async () => {
    const html = renderToStaticMarkup(await App({ searchParams: Promise.resolve({}) }));
    for (const view of ["week", "sprints", "tasks", "releases"]) expect(html).toContain(`/app?view=${view}`);
  });
});
