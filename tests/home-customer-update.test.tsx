import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// PM-2-2: Growth's update over Who it is for on the homepage. The update sits
// above the way in, labelled Sprint 2 and Growth, and the original stays beneath
// it, marked as deprecated. The database and motion toolbox are mocked.

const spine = {
  getRoadmapItems: vi.fn(),
  getRuns: vi.fn(),
  getSpec: vi.fn(),
  getCampaigns: vi.fn(),
};
vi.mock("@/lib/spine", () => ({
  getRoadmapItems: () => spine.getRoadmapItems(),
  getRuns: () => spine.getRuns(),
  getSpec: (n: number) => spine.getSpec(n),
  getCampaigns: () => spine.getCampaigns(),
}));
const getSprintCount = vi.fn<() => Promise<number>>();
vi.mock("@/lib/product-metrics", () => ({ getSprintCount: () => getSprintCount() }));
vi.mock("../design/motion", () => {
  function Pass({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }
  function Scene({ children, className }: { children?: ReactNode; className?: string }) {
    return <section className={className}>{children}</section>;
  }
  return { MotionRoot: Pass, useMotion: () => ({}), Scene, Pin: Pass, Layer: Pass, Reveal: Pass, SplitText: Pass, ScrollColor: Pass };
});

import Home from "../app/page";

describe("the homepage's who-it-is-for update (PM-2-2)", () => {
  beforeEach(() => {
    getSprintCount.mockResolvedValue(2);
    spine.getCampaigns.mockResolvedValue([]);
    spine.getRoadmapItems.mockResolvedValue([]);
    spine.getRuns.mockResolvedValue([]);
    spine.getSpec.mockResolvedValue({ number: 2, tickets: [] });
  });

  it("shows the update text, labelled Sprint 2 and Growth", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain("Built for");
    expect(html).toContain("founders building alone");
    expect(html).toContain("The product is the team you do not have to hire");
    expect(html).toContain("Update · Sprint 2 · Growth");
  });

  it("places the update above the way in, in large type", async () => {
    const html = renderToStaticMarkup(await Home());
    const update = html.indexOf('data-element="home.customer.update"');
    expect(update).toBeGreaterThan(-1);
    expect(update).toBeLessThan(html.indexOf('data-element="home.actions"'));
    expect(html).toContain("declarative home-customer-update");
  });

  it("keeps the original beneath the update, marked as deprecated", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain("Deprecated in Sprint 2");
    expect(html).toContain("For founders building alone.");
    expect(html.indexOf("Built for")).toBeLessThan(html.indexOf("Deprecated in Sprint 2"));
    expect(html.indexOf("Deprecated in Sprint 2")).toBeLessThan(html.indexOf("You have"));
  });
});
