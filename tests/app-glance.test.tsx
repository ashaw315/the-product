import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/glance (PM-1-4): five values awaited from the metrics library, each on
// its own line with a plain label, under one heading and no chart.

vi.mock("@/lib/product-metrics", () => ({
  getSprintCount: vi.fn(async () => 4),
  getFeatureCount: vi.fn(async () => 9),
  getVelocity: vi.fn(async () => 3.5),
  getEngagement: vi.fn(async () => 120),
  getTestsPassing: vi.fn(async () => 100),
}));

import Glance from "../app/app/glance/page";

describe("/app/glance", () => {
  it("shows the five values on their own lines with plain labels", async () => {
    const html = renderToStaticMarkup(await Glance());
    expect(html).toContain("Sprints completed");
    expect(html).toContain("Features shipped");
    expect(html).toContain("Tickets per sprint");
    expect(html).toContain("Visits");
    expect(html).toContain("Tests passing");
    expect(html.match(/<dt /g)?.length).toBe(5);
    expect(html).toContain(">3.5<");
    expect(html).toContain(">100%<");
  });

  it("has one heading and no chart", async () => {
    const html = renderToStaticMarkup(await Glance());
    expect(html.match(/<h[1-6]/g)?.length).toBe(1);
    expect(html).not.toContain("<svg");
    expect(html).not.toContain("<canvas");
  });
});
