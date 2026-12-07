import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The homepage stamp after Sprint 1: the Essence update reads "Built, and still
// building." and the Sprint 0 stamp stays beneath it as the record. The metric
// function is mocked and the motion toolbox is replaced by plain wrappers.

const getSprintCount = vi.fn<() => Promise<number>>();
vi.mock("@/lib/product-metrics", () => ({ getSprintCount: () => getSprintCount() }));
vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0 }) }));

vi.mock("../design/motion", () => {
  function Pass({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }
  function Scene({ children, className }: { children?: ReactNode; className?: string }) {
    return <section className={className}>{children}</section>;
  }
  return {
    MotionRoot: Pass,
    useMotion: () => ({}),
    Scene,
    Pin: Pass,
    Layer: Pass,
    Reveal: Pass,
    SplitText: Pass,
    ScrollColor: Pass,
  };
});

import Home from "../app/page";

// The text the stamp element holds, with its markup removed.
function stampText(html: string): string | null {
  const m = html.match(/data-element="home\.scaffold\.stamp"[^>]*>([^<]*)<\/p>/);
  return m ? m[1] : null;
}

describe("the homepage stamp in Sprint 1", () => {
  beforeEach(() => getSprintCount.mockReset());

  it("reads the new line, and nothing else, in the stamp", async () => {
    getSprintCount.mockResolvedValue(1);
    const html = await renderToStaticMarkup(await Home());
    expect(stampText(html)).toBe("Built, and still building.");
  });

  it("labels the change as Essence's update for Sprint 1", async () => {
    getSprintCount.mockResolvedValue(1);
    const html = await renderToStaticMarkup(await Home());
    expect(html).toContain("Update · Sprint 1 · Essence");
  });

  it("keeps the Sprint 0 stamp beneath the update, marked as deprecated", async () => {
    getSprintCount.mockResolvedValue(1);
    const html = await renderToStaticMarkup(await Home());
    expect(stampText(html)).not.toContain("Building");
    const record = html.slice(html.indexOf('data-element="home.scaffold.record"'));
    expect(record).toContain("Deprecated in Sprint 1");
    expect(record).toContain("Building");
  });
});
