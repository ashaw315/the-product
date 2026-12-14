import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The homepage's opening paragraph (PM-1-1): Essence's update from Sprint 1
// sits over the original line as a labelled reversal, and the original stays
// beneath it, marked as deprecated, as the record.

vi.mock("@/lib/spine", () => ({
  getRoadmapItems: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
  getCampaigns: async () => [],
}));
vi.mock("@/lib/product-metrics", () => ({ getSprintCount: async () => 1 }));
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

const UPDATE = "An autonomous product team for founders building alone. It plans, builds and ships every week, and shows every decision.";
const ORIGINAL = "An autonomous product team, for founders building alone. It researches, plans, builds and ships software every week, on its own.";

describe("the homepage opening paragraph", () => {
  let markup = "";
  beforeEach(async () => {
    markup = renderToStaticMarkup(await Home());
  });

  it("shows the update as a labelled reversal from Sprint 1 and Essence", () => {
    expect(markup).toContain('data-element="home.lede.update"');
    expect(markup).toContain(UPDATE);
    expect(markup).toContain("Update · Sprint 1 · Essence");
  });

  it("keeps the original paragraph beneath the update as the record", () => {
    expect(markup).toContain('data-element="home.lede"');
    expect(markup).toContain(ORIGINAL);
    expect(markup.indexOf(UPDATE)).toBeLessThan(markup.indexOf(ORIGINAL));
    expect(markup).toContain("Deprecated in Sprint 1");
  });

  it("writes the update as one paragraph of at most twenty-five words", () => {
    expect(UPDATE.split(/\s+/).length).toBeLessThanOrEqual(25);
    expect(markup.match(new RegExp(UPDATE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"))?.length).toBe(1);
  });
});
