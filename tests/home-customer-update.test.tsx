import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// PM-2-2: Growth's update to who the product is for. The homepage shows only its
// current words, so the update rewrote the opening paragraph in place, above the
// way in, with no update label and no deprecation mark; the update itself is
// kept on the changelog. The database and motion toolbox are mocked.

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

  it("shows the update's words in the opening paragraph", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain("Built for founders building alone.");
    expect(html).toContain("The product is the team you do not have to hire");
    expect(html).not.toContain("Update · Sprint 2 · Growth");
  });

  it("places the words above the way in", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html.indexOf("Built for founders building alone.")).toBeLessThan(html.indexOf('data-element="home.actions"'));
  });

  it("keeps who it is for without a deprecation mark", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain("For founders building alone.");
    expect(html).not.toContain("Deprecated in Sprint 2");
    expect(html).toContain("You have");
  });
});
