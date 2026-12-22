import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The homepage's opening paragraph. The homepage shows only its current words:
// Sprint 1's and Sprint 2's updates rewrote the paragraph in place, and the
// earlier words are kept on the changelog and in the record, not on the page.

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

const CURRENT =
  "Built for founders building alone. The product is the team you do not have to hire: every week it researches, plans, builds and ships, and it shows you every decision.";
const EARLIER = [
  "An autonomous product team for founders building alone. It plans, builds and ships every week, and shows every decision.",
  "An autonomous product team, for founders building alone. It researches, plans, builds and ships software every week, on its own.",
];

describe("the homepage opening paragraph", () => {
  let markup = "";
  beforeEach(async () => {
    markup = renderToStaticMarkup(await Home());
  });

  it("shows the current words once, in the opening paragraph", () => {
    expect(markup).toContain('data-element="home.lede"');
    expect(markup.split(CURRENT).length - 1).toBe(1);
  });

  it("keeps earlier words, update labels and deprecation marks off the homepage", () => {
    for (const words of EARLIER) expect(markup).not.toContain(words);
    expect(markup).not.toMatch(/Update · Sprint \d/);
    expect(markup).not.toMatch(/Deprecated/);
    expect(markup).not.toContain('class="reversal"');
  });

  it("sets the paragraph in one style, with no label or eyebrow inside it", () => {
    const at = markup.indexOf('data-element="home.lede"');
    const paragraph = markup.slice(at, markup.indexOf("</p>", at));
    expect(paragraph).not.toMatch(/<span|<strong|<em/);
  });
});
