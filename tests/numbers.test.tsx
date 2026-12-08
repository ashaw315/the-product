import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The numbers page: the product's measures, each with a plain label. The metric
// functions are mocked, so nothing needs a database.

vi.mock("@/lib/product-metrics", () => ({
  getNorthStar: async () => 42,
  getEngagement: async () => 310,
  getVelocity: async () => 6.5,
  getFeatureCount: async () => 19,
  getTestsPassing: async () => 100,
  getSprintCount: async () => 2,
  getUser: () => ({ id: "the-user", name: "the user", plan: "the plan" }),
  getAllMetrics: async () => ({}),
}));
vi.mock("../design/motion", () => {
  function Pass({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }
  return {
    MotionRoot: Pass,
    useMotion: () => ({}),
    Scene: Pass,
    Pin: Pass,
    Layer: Pass,
    Reveal: Pass,
    SplitText: Pass,
    ScrollColor: Pass,
  };
});

import Numbers from "../app/numbers/page";

describe("the numbers page", () => {
  it("sets the sprint count large, with one sentence on what a sprint is", async () => {
    const html = renderToStaticMarkup(await Numbers());
    expect(html).toContain('data-element="numbers.sprints"');
    expect(html).toContain('class="declarative"');
    expect(html).toContain(">2</p>");
    expect(html).toContain("A sprint is one week of planned and shipped work.");
  });

  it("shows the users so far from getUser(), with the sentence that every visitor is the user", async () => {
    const html = renderToStaticMarkup(await Numbers());
    expect(html).toContain('data-element="numbers.users"');
    expect(html).toMatch(/id="numbers-users-count"[^>]*>1<\/p>/);
    expect(html).toContain("Every visitor is counted as the user, and no account is needed.");
  });

  it("shows the north star, engagement, velocity, feature count and tests passing, each labelled", async () => {
    const html = renderToStaticMarkup(await Numbers());
    for (const label of ["North star", "Engagement", "Velocity", "Feature count", "Tests passing"]) {
      expect(html).toContain(`>${label}</dt>`);
    }
    expect(html).toContain(">42</dd>");
    expect(html).toContain(">310</dd>");
    expect(html).toContain(">19</dd>");
    expect(html).toContain(">100%</dd>");
  });
});
