import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/numbers (PM-1-5): every metric from getAllMetrics with its value and a
// one-sentence meaning, the North Star with its formula in words.

vi.mock("@/lib/product-metrics", () => ({
  getAllMetrics: vi.fn(async () => ({
    sprintCount: 4,
    featureCount: 9,
    velocity: 3.5,
    engagement: 120,
    northStar: 50,
    testsPassing: 100,
  })),
}));

import Numbers from "../app/app/numbers/page";

describe("/app/numbers", () => {
  it("shows every metric with its value and a meaning", async () => {
    const html = renderToStaticMarkup(await Numbers());
    for (const label of ["North star", "Sprints completed", "Features shipped", "Tickets per sprint", "Visits", "Tests passing"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain(">50<");
    expect(html).toContain(">3.5<");
    expect(html).toContain(">100%<");
  });

  it("states the North Star formula in words", async () => {
    const html = renderToStaticMarkup(await Numbers());
    expect(html).toContain("Sprints completed plus one, times features shipped plus one.");
  });
});
