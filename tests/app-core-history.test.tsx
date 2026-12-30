import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/core/history (PM-3-7): each sprint's core as one sentence, newest first,
// with Sprint 1 included and every row linked to its sprint on the timeline.
// The sprint record is mocked.

vi.mock("@/lib/spine", () => ({
  getRoadmap: async () => [
    { number: 2, title: "Second sprint", vision: "Make the core visible every week.", shipped: false },
    { number: 1, title: "First sprint", vision: "Start the product in the open.", shipped: true },
  ],
  getRuns: async () => [],
  getSpec: async () => null,
  getRoadmapItems: async () => [],
}));

import Page from "../app/app/core/history/page";

describe("/app/core/history", () => {
  it("lists each sprint's core newest first", async () => {
    const html = renderToStaticMarkup(await Page());
    const newest = html.indexOf("Make the core visible every week.");
    const first = html.indexOf("Start the product in the open.");
    expect(newest).toBeGreaterThan(-1);
    expect(first).toBeGreaterThan(-1);
    expect(newest).toBeLessThan(first);
  });

  it("sets the newest sprint's core in the largest type", async () => {
    const html = renderToStaticMarkup(await Page());
    const latest = html.slice(html.indexOf("core-history.latest"), html.indexOf("core-history.list"));
    expect(latest).toContain('class="hero"');
    expect(latest).toContain("Make the core visible every week.");
  });

  it("includes Sprint 1 with its sentence from the record, linked to the timeline", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Sprint 1");
    expect(html).toContain("Start the product in the open.");
    expect(html).toContain('href="/app/sprints/timeline#sprint-1"');
    expect(html).toContain('href="/app/sprints/timeline#sprint-2"');
  });
});
