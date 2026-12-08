import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The plain key on the homepage: a titled section directly below the line, with
// Built, Still building, Deprecated and Sprint each defined in one sentence.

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
import { PlainKey } from "../app/components/PlainKey";
import { TERMS } from "../app/components/terms";

describe("the plain key", () => {
  it("is titled and defines each of the four words in one sentence", () => {
    const html = renderToStaticMarkup(<PlainKey />);
    expect(html).toContain("What these words mean");
    for (const word of ["Built", "Still building", "Deprecated", "Sprint"]) {
      expect(html).toContain(`>${word}</a>`);
    }
    for (const t of TERMS) expect(html).toContain(t.plain);
  });

  it("links each term to its entry in the glossary", () => {
    const html = renderToStaticMarkup(<PlainKey />);
    for (const t of TERMS) expect(html).toContain(`href="/glossary#${t.slug}"`);
  });

  it("sits on the homepage directly below the line", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html.indexOf('data-element="home.line"')).toBeLessThan(html.indexOf('data-element="home.key"'));
    expect(html.indexOf('data-element="home.key"')).toBeLessThan(html.indexOf('data-element="home.scaffold"'));
  });
});
