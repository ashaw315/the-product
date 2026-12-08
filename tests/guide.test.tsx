import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The guide to the press: a page head, three sentences, the press count in one
// of them, and a link back to the product. The store is mocked, so no database is needed.

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 7 }) }));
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

import Guide from "../app/guide/page";

describe("the guide to the press", () => {
  it("states what the product is and what its one action does", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html).toContain("The product is a public web application that shows its own usage and its own construction.");
    expect(html).toContain("Pressing the button on the homepage adds one to the count, and nothing else is recorded.");
  });

  it("states the press count in one sentence", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html).toContain("The count is every press so far, and it now stands at 7.");
  });

  it("opens with the page head, then sets three sentences of body text", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html.match(/<h1[ >]/g)?.length).toBe(1);
    expect(html).toContain("How the press works.");
    const body = html.slice(html.indexOf('data-element="guide.body"'), html.indexOf('data-element="guide.path"'));
    expect(body.match(/<p[ >]/g)?.length).toBe(3);
  });

  it("shows three numbered steps, the first to the press section on the homepage", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html.match(/<li data-element="guide\.path\.\d"/g)?.length).toBe(3);
    expect(html).toContain('href="/#press"');
    expect(html).toContain('href="#count"');
    expect(html).toContain('id="count"');
  });

  it("names each step for where it goes, the last one on to the reading order", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html).toContain(">Go to the press</a>");
    expect(html).toContain(">What the count means</a>");
    const next = html.match(/<a[^>]*>Where to read next<\/a>/)?.[0] ?? "";
    expect(next).toContain('href="/reading-order"');
  });

  it("links back to the product", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html).toContain('href="/"');
    expect(html).toContain("Back to the product");
  });
});
