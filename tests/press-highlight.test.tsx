import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The press highlight on the homepage: a link to the press section, placed
// below the start here strip on the first screen.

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
import { PressHighlight } from "../app/components/PressHighlight";

describe("the press highlight", () => {
  it("links to the press section by its anchor", () => {
    const html = renderToStaticMarkup(<PressHighlight />);
    expect(html).toContain('data-element="home.press.highlight"');
    expect(html).toContain('href="#press"');
    expect(html).toContain("Go to the press");
  });

  it("sits on the homepage below the start here strip and above the stamps", async () => {
    const html = renderToStaticMarkup(await Home());
    const start = html.indexOf('data-element="home.start"');
    const highlight = html.indexOf('data-element="home.press.highlight"');
    const stamp = html.indexOf('data-element="home.scaffold"');
    expect(start).toBeLessThan(highlight);
    expect(highlight).toBeLessThan(stamp);
    expect(html).toContain('href="#press"');
  });
});
