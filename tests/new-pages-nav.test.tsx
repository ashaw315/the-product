import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The navigation strip shows on each of the six new pages, with a link to each
// of them. The store and the metrics are mocked, so nothing needs a database.

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0 }) }));
vi.mock("@/lib/product-metrics", () => ({
  getNorthStar: async () => 1,
  getEngagement: async () => 1,
  getVelocity: async () => 1,
  getFeatureCount: async () => 1,
  getTestsPassing: async () => 100,
  getSprintCount: async () => 1,
  getUser: () => ({ id: "the-user", name: "the user", plan: "the plan" }),
  getAllMetrics: async () => ({ sprintCount: 1, featureCount: 1, velocity: 1, engagement: 1, northStar: 1, testsPassing: 100 }),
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

import Glossary from "../app/glossary/page";
import Stamps from "../app/stamps/page";
import ReadingOrder from "../app/reading-order/page";
import Numbers from "../app/numbers/page";
import Features from "../app/features/page";
import FirstVisit from "../app/first-visit/page";
import { NEW_PAGES } from "../app/components/NewPagesNav";

const pages: [string, () => ReactNode | Promise<ReactNode>, string][] = [
  ["glossary", () => <Glossary />, "glossary.nav"],
  ["stamps", () => <Stamps />, "stamps.nav"],
  ["reading-order", () => <ReadingOrder />, "reading-order.nav"],
  ["numbers", () => Numbers(), "numbers.nav"],
  ["features", () => <Features />, "features.nav"],
  ["first-visit", () => <FirstVisit />, "first-visit.nav"],
];

describe("the navigation strip on the new pages", () => {
  it("lists the six new pages", () => {
    expect(NEW_PAGES.map((p) => p.href)).toEqual([
      "/glossary",
      "/stamps",
      "/reading-order",
      "/numbers",
      "/features",
      "/first-visit",
    ]);
  });

  for (const [name, render, element] of pages) {
    it(`renders the strip on /${name}, with a link to each new page`, async () => {
      const html = renderToStaticMarkup((await render()) as never);
      expect(html).toContain(`data-element="${element}"`);
      for (const p of NEW_PAGES) expect(html).toContain(`href="${p.href}"`);
    });
  }
});
