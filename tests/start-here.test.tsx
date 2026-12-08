import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The start here strip on the homepage: one main link to the reading order, a
// link to the glossary, and it sits between the headline and the first stamp.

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
import { StartHere } from "../app/components/StartHere";

describe("the start here strip", () => {
  it("has one main link to the reading order and one link to the glossary", () => {
    const html = renderToStaticMarkup(<StartHere />);
    expect(html).toContain('data-action="start"');
    expect(html).toContain('href="/reading-order"');
    expect(html).toContain("Read the reading order</a>");
    expect(html).toContain('href="/glossary"');
    expect(html).toContain("Open the glossary</a>");
  });

  it("sits between the headline and the first stamp on the homepage", async () => {
    const html = renderToStaticMarkup(await Home());
    const line = html.indexOf('data-element="home.line"');
    const start = html.indexOf('data-element="home.start"');
    const stamp = html.indexOf('data-element="home.scaffold.stamp"');
    expect(line).toBeLessThan(start);
    expect(start).toBeLessThan(stamp);
  });
});
