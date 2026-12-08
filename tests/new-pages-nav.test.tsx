import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The Get started strip shows on each Get started page, with a link to each of
// them. Its pages are the footer's Get started group, so the two agree. The
// store and the metrics are mocked, so nothing needs a database.

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0 }) }));
vi.mock("@/lib/product-metrics", () => ({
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
import Guide from "../app/guide/page";
import FirstVisit from "../app/first-visit/page";
import { NEW_PAGES } from "../app/components/NewPagesNav";
import { SITE_MAP } from "../design/site-links";

const pages: [string, () => ReactNode | Promise<ReactNode>, string][] = [
  ["first-visit", () => FirstVisit(), "first-visit.nav"],
  ["reading-order", () => <ReadingOrder />, "reading-order.nav"],
  ["guide", () => Guide(), "guide.nav"],
  ["glossary", () => Glossary(), "glossary.nav"],
  ["stamps", () => Stamps(), "stamps.nav"],
];

describe("the Get started strip", () => {
  it("lists the footer's Get started pages, in the same order", () => {
    const group = SITE_MAP.find((g) => g.title === "Get started");
    expect(NEW_PAGES).toEqual(group?.links);
    expect(NEW_PAGES.map((p) => p.href)).toEqual(pages.map(([name]) => `/${name}`));
  });

  for (const [name, render, element] of pages) {
    it(`renders the strip on /${name}, with a link to each page and this one marked`, async () => {
      const html = renderToStaticMarkup((await render()) as never);
      expect(html).toContain(`data-element="${element}"`);
      expect(html).toContain('aria-label="Get started"');
      for (const p of NEW_PAGES) expect(html).toContain(`href="${p.href}"`);
      const current = html.match(/<a [^>]*aria-current="page"[^>]*>/g) ?? [];
      expect(current.length).toBe(1);
      expect(current[0]).toContain(`href="/${name}"`);
    });
  }
});
