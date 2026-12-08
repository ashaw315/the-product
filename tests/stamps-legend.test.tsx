import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The stamps legend: every stamp on the homepage with its name once, its
// meaning and its page, and a link to it from the plain key.

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0 }) }));
vi.mock("@/lib/product-metrics", () => ({
  getSprintCount: async () => 1,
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

import Stamps from "../app/stamps/page";
import Home from "../app/page";
import { STAMPS } from "../app/components/stamps";

const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("the stamps legend", () => {
  it("lists each stamp once, with its name, meaning and page", async () => {
    const html = renderToStaticMarkup(await Stamps());
    for (const s of STAMPS) {
      expect(count(html, `>${s.name}</dt>`)).toBe(1);
      expect(html).toContain(s.meaning);
      expect(html).toContain(s.page);
    }
  });

  it("is linked from the plain key on the homepage", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('href="/stamps"');
    expect(html).toContain("See every stamp");
  });
});
