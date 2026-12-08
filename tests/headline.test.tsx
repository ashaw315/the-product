import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The homepage headline: the line, set in a heading element at the largest
// heading size on the page, in one flat ink color with its words unchanged.

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0 }) }));
vi.mock("@/lib/product-metrics", () => ({ getSprintCount: async () => 1 }));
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

import Home from "../app/page";
import { LINE_BREAK } from "../design/eras";

describe("the homepage headline", () => {
  it("is a heading element that holds the line", async () => {
    const html = renderToStaticMarkup(await Home());
    const start = html.indexOf('<h1 data-element="home.headline"');
    expect(start).toBeGreaterThanOrEqual(0);
    const end = html.indexOf("</h1>", start);
    expect(html.slice(start, end)).toContain('data-element="home.line"');
  });

  it("keeps the line's words exactly", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain(`aria-label="${LINE_BREAK.join(" ")}"`);
    expect(LINE_BREAK.join(" ")).toBe("Built for what comes next.");
  });

  it("uses the heading size and flat ink color, not a second accent", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('class="declarative"');
    expect(html).not.toMatch(/<h1[^>]*accent/);
  });
});
