import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The building stamp on the homepage, with Growth's update placed over it. The
// update's words come first and the original "Building" stamp stays beneath.
// The store and the metrics are mocked; the motion toolbox is plain wrappers.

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

describe("the building stamp", () => {
  it("shows Growth's update in plain words, labelled as Sprint 2", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('data-element="home.scaffold.building"');
    expect(html).toContain("Built, and still being built");
    expect(html).toContain("Update · Sprint 2 · Growth");
  });

  it("keeps the original Building stamp beneath the update", async () => {
    const html = renderToStaticMarkup(await Home());
    const update = html.indexOf("Built, and still being built");
    const original = html.indexOf('data-element="home.scaffold.building.original"');
    expect(original).toBeGreaterThan(update);
    expect(html.slice(original)).toContain(">Building</span>");
    expect(html).toContain("Deprecated in Sprint 2");
  });

  it("keeps the earlier stamp and its record in place", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('data-element="home.scaffold.stamp"');
    expect(html).toContain("Built, and still building.");
  });
});
