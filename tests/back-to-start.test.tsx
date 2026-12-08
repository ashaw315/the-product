import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Each of the six new pages ends with a Back to the start link to the homepage,
// and that link is the last element on the page. The store and the metrics are
// mocked, so nothing needs a database.

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0, choices: { Yes: 0, No: 0 } }) }));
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

const pages: [string, () => ReactNode | Promise<ReactNode>][] = [
  ["glossary", () => Glossary()],
  ["stamps", () => Stamps()],
  ["reading-order", () => ReadingOrder()],
  ["numbers", () => Numbers()],
  ["features", () => Features()],
  ["first-visit", () => FirstVisit()],
];

describe("the back to the start link on the new pages", () => {
  for (const [name, render] of pages) {
    it(`ends /${name} with a link to the homepage, as its last element`, async () => {
      const html = renderToStaticMarkup((await render()) as never);
      const main = html.slice(0, html.lastIndexOf("</main>"));
      expect(main).toMatch(new RegExp(`data-element="${name}\\.back"[^>]*>.*Back to the start</a></p>$`));
      expect(main).toContain('href="/"');
    });
  }
});
