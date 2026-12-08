import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The stamp reach: one figure per stamp, each reach a whole percentage read
// from getAllMetrics(). The metrics are mocked, so nothing needs a database.

vi.mock("@/lib/product-metrics", () => ({
  getAllMetrics: async () => ({ sprintCount: 13, featureCount: 19, velocity: 6, engagement: 310, northStar: 42, testsPassing: 97 }),
}));
vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0 }) }));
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

import Stamps from "../app/stamps/page";
import { STAMPS } from "../app/components/stamps";
import { PLANNED_SPRINTS } from "../app/components/ReachTable";

const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("the stamp reach", () => {
  it("has one figure per stamp", async () => {
    const html = renderToStaticMarkup(await Stamps());
    expect(count(html, 'data-element="stamps.reach.')).toBe(STAMPS.length);
    for (const s of STAMPS) expect(count(html, `data-element="stamps.reach.${s.slug}"`)).toBe(1);
  });

  it("shows each reach as a whole percentage", async () => {
    const html = renderToStaticMarkup(await Stamps());
    expect(html).toContain(">97%</p>");
    expect(html).toContain(">3%</p>");
    expect(html).toContain(">25%</p>");
    expect(html).not.toMatch(/\d\.\d+%/);
  });

  it("reads each reach against the 53 planned sprints, with deprecated beside update", async () => {
    const html = renderToStaticMarkup(await Stamps());
    const reach = (slug: string) =>
      html.slice(html.indexOf(`data-element="stamps.reach.${slug}"`)).match(/>(\d+)%</)?.[1];
    expect(PLANNED_SPRINTS).toBe(53);
    expect(reach("update")).toBe(String(Math.round((13 / 53) * 100)));
    expect(reach("deprecated")).toBe(reach("update"));
  });
});
