import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/compare (PM-2-12): sprints completed, features shipped, tests passing and
// visits, each awaited from the metric functions, each labelled with one
// sentence, and the feature count in the largest type. The metrics are mocked.

const getSprintCount = vi.fn<() => Promise<number>>();
const getFeatureCount = vi.fn<() => Promise<number>>();
const getTestsPassing = vi.fn<() => Promise<number>>();
const getEngagement = vi.fn<() => Promise<number>>();
vi.mock("@/lib/product-metrics", () => ({
  getSprintCount: () => getSprintCount(),
  getFeatureCount: () => getFeatureCount(),
  getTestsPassing: () => getTestsPassing(),
  getEngagement: () => getEngagement(),
}));

import Compare from "../app/app/compare/page";

describe("/app/compare", () => {
  beforeEach(() => {
    getSprintCount.mockResolvedValue(2);
    getFeatureCount.mockResolvedValue(17);
    getTestsPassing.mockResolvedValue(100);
    getEngagement.mockResolvedValue(342);
  });

  it("awaits the four metrics and shows all four labels", async () => {
    const html = renderToStaticMarkup(await Compare());
    expect(getSprintCount).toHaveBeenCalled();
    expect(getFeatureCount).toHaveBeenCalled();
    expect(getTestsPassing).toHaveBeenCalled();
    expect(getEngagement).toHaveBeenCalled();
    for (const label of ["Sprints completed", "Features shipped", "Tests passing", "Visits"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain(">2<");
    expect(html).toContain("100%");
    expect(html).toContain(">342<");
  });

  it("gives each number a sentence on what it means", async () => {
    const html = renderToStaticMarkup(await Compare());
    expect(html).toContain("Each sprint is one week of work");
    expect(html).toContain("Each feature is a piece of the roadmap");
    expect(html.match(/class="figure-note"/g)?.length).toBe(4);
  });

  it("sets the feature count in the largest type", async () => {
    const html = renderToStaticMarkup(await Compare());
    expect(html).toContain('class="declarative">17</span>');
  });
});
