import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The press section on the homepage. The store and the metrics are mocked, so
// nothing needs a database; the motion toolbox is replaced by plain wrappers.

const tally = vi.fn(async (_name: string) => ({ total: 7 }));
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));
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
import { PressSection } from "../app/components/PressSection";

describe("the press section", () => {
  it("renders a heading, one sentence, the count and the link to the guide", () => {
    const html = renderToStaticMarkup(<PressSection total={7} />);
    expect(html).toContain('data-element="home.press"');
    expect(html).toContain("<h2");
    expect(html).toContain("Press to count");
    expect(html).toContain("Each press adds one to the count of presses, and nothing else is kept.");
    expect(html).toContain("Presses so far: 7");
    expect(html).toContain('href="/guide"');
    expect(html).toContain("What this does");
    expect(html).toContain('data-action="main"');
  });

  it("is placed on the homepage below the line, reading the press-count collection", async () => {
    tally.mockClear();
    const html = renderToStaticMarkup(await Home());
    expect(tally).toHaveBeenCalledWith("press-count");
    expect(html).toContain("Presses so far: 7");
    expect(html.indexOf('data-element="home.line"')).toBeLessThan(html.indexOf('data-element="home.press"'));
  });
});
