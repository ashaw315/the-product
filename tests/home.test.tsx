import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The homepage at Sprint 0: the line in the hero, and the product marked as
// still being built. The metric functions are mocked, and the motion toolbox
// is replaced by plain wrappers, so nothing needs a browser or a database.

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
import { LINE_BREAK } from "../design/eras";

async function render() {
  return renderToStaticMarkup(await Home());
}

describe("the homepage at Sprint 0", () => {
  beforeEach(() => {
    getSprintCount.mockReset();
  });

  it("holds the line in the hero", async () => {
    getSprintCount.mockResolvedValue(0);
    const html = await render();
    expect(html).toContain('data-element="home.line"');
    expect(html).toContain(`aria-label="${LINE_BREAK.join(" ")}"`);
  });

  it("marks the product as still being built", async () => {
    getSprintCount.mockResolvedValue(0);
    const html = await render();
    expect(html).toContain('data-element="home.scaffold"');
    expect(html).toContain("Building");
  });

  it("shows no dashboard: no metric tiles and no numbers beside the line", async () => {
    getSprintCount.mockResolvedValue(0);
    const html = await render();
    expect(html).not.toMatch(/metric|velocity|engagement|north star/i);
  });

  it("still renders when the database can't be reached", async () => {
    getSprintCount.mockRejectedValue(new Error("DATABASE_URL is not set"));
    const html = await render();
    expect(html).toContain('data-element="home.line"');
  });
});

describe("the superseded band on the homepage", () => {
  beforeEach(() => {
    getSprintCount.mockReset();
  });

  it("is a solid tint of the patch's fill, with its text in the ink on its own element", async () => {
    getSprintCount.mockResolvedValue(1);
    const html = await render();
    expect(html).toMatch(/data-element="home\.scaffold\.band"[^>]*background:var\(--era-fill\)/);
    expect(html).toMatch(/data-element="home\.scaffold\.band\.text"[^>]*color:var\(--era-ink\)/);
    expect(html).not.toMatch(/color-mix|opacity/);
  });

  it("leaves one grid unit of space between the band and the Building pill", async () => {
    getSprintCount.mockResolvedValue(1);
    const html = await render();
    expect(html).toMatch(/data-element="home\.scaffold\.building"[^>]*margin-top:var\(--space\)/);
  });
});
