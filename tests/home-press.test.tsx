import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The press section on the homepage: one heading, one sentence, the count from
// the press-count collection, the one main button, and the link to /guide. The
// metric function and the feature store are mocked, so nothing needs a database.

const getSprintCount = vi.fn<() => Promise<number>>();
vi.mock("@/lib/product-metrics", () => ({ getSprintCount: () => getSprintCount() }));

const tally = vi.fn<(name: string) => Promise<{ total: number }>>();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));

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
import collections from "../app/collections.json";

async function render() {
  return renderToStaticMarkup(await Home());
}

describe("the press section on the homepage", () => {
  beforeEach(() => {
    getSprintCount.mockReset();
    tally.mockReset();
    getSprintCount.mockResolvedValue(1);
    tally.mockResolvedValue({ total: 7 });
  });

  it("opens below the hero with a heading of no more than four words", async () => {
    const html = await render();
    expect(html.indexOf('data-element="home.press"')).toBeGreaterThan(html.indexOf('data-element="home.line"'));
    const heading = html.match(/data-element="home\.press\.heading"[^>]*>([^<]*)<\/h2>/);
    expect(heading?.[1].trim().split(/\s+/).length).toBeLessThanOrEqual(4);
  });

  it("states what the action does in one sentence", async () => {
    const html = await render();
    expect(html).toContain(
      "Each press adds one to the count, so the product shows how many people have pressed it.",
    );
  });

  it("shows the count read from the press-count collection", async () => {
    const html = await render();
    expect(tally).toHaveBeenCalledWith("press-count");
    expect(html).toMatch(/data-element="home\.press\.count"[^>]*>7 presses so far/);
  });

  it("holds one main button that is not disabled on load", async () => {
    const html = await render();
    const buttons = html.match(/<button[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toContain('data-action="main"');
    expect(buttons[0]).not.toContain("disabled");
  });

  it("links What this does to /guide", async () => {
    const html = await render();
    expect(html).toMatch(/<a[^>]*href="\/guide"[^>]*>What this does<\/a>/);
  });

  it("still renders with a count of zero when the store can't be reached", async () => {
    tally.mockRejectedValue(new Error("DATABASE_URL is not set"));
    const html = await render();
    expect(html).toMatch(/data-element="home\.press\.count"[^>]*>0 presses so far/);
  });

  it("declares press-count as a count collection", () => {
    expect(collections.collections["press-count"]).toMatchObject({ kind: "count" });
  });
});
