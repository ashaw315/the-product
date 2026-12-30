import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/era (PM-3-11): the era's role model, its mission exactly as recorded, and
// its three practices. The role models are mocked.

const MISSION = "Build the product in the open, one sprint at a time";

vi.mock("@/lib/spine", () => ({
  getRoleModels: async () => [
    {
      era: 1,
      sprint_number: 1,
      name: "Old role model",
      nominated_by: "x",
      reason: "x",
      mission: "An earlier mission",
      practices: ["An earlier practice"],
      nominations: [],
    },
    {
      era: 2,
      sprint_number: 3,
      name: "GOV.UK",
      nominated_by: "x",
      reason: "Plain pages that people can use",
      mission: MISSION,
      practices: ["Show every decision on the decisions page", "Keep every update beside what it replaced", "Ask the users in every sprint"],
      nominations: [],
    },
  ],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
}));

import Page from "../app/app/era/page";

describe("/app/era", () => {
  it("shows the mission exactly as the record gives it", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain(MISSION);
    expect(html).not.toContain("An earlier mission");
  });

  it("names GOV.UK as the role model, and the three practices in order", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("GOV.UK");
    const first = html.indexOf("Show every decision on the decisions page");
    const second = html.indexOf("Keep every update beside what it replaced");
    const third = html.indexOf("Ask the users in every sprint");
    expect(first).toBeGreaterThan(-1);
    expect(first).toBeLessThan(second);
    expect(second).toBeLessThan(third);
    expect(html.match(/data-element="era.practice-\d"/g)?.length).toBe(3);
  });

  it("sets GOV.UK and the mission in larger type than the practices", async () => {
    const html = renderToStaticMarkup(await Page());
    const tile = html.slice(html.indexOf("era.role-model"), html.indexOf("era.practices"));
    expect(tile.match(/class="heading"/g)?.length).toBe(2);
    const practices = html.slice(html.indexOf("era.practices"));
    expect(practices).not.toContain('class="heading"');
  });
});
