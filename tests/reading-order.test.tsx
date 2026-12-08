import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The reading order page: the seven pages in order, each with one sentence.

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

import ReadingOrder from "../app/reading-order/page";
import { READING_ORDER } from "../app/components/reading-order";

describe("the reading order page", () => {
  it("lists the pages in the order a new visitor should read them", () => {
    expect(READING_ORDER.map((p) => p.href)).toEqual([
      "/",
      "/glossary",
      "/stamps",
      "/numbers",
      "/roadmap",
      "/changelog",
      "/press",
    ]);
  });

  // The next-page link of each entry, in page order, whatever the attribute order.
  const nextLinks = (html: string) =>
    html.match(/<a [^>]*data-element="reading-order\.\d+\.next"[^>]*>[^<]*<\/a>/g) ?? [];

  it("links Next from every entry except the last, to the following page by name", () => {
    const links = nextLinks(renderToStaticMarkup(<ReadingOrder />));
    expect(links.length).toBe(READING_ORDER.length);
    for (let i = 0; i < READING_ORDER.length - 1; i++) {
      expect(links[i]).toContain(`href="${READING_ORDER[i + 1].href}"`);
      expect(links[i]).toContain(`>Next: ${READING_ORDER[i + 1].label}</a>`);
    }
  });

  it("ends with a link back to the start on the last entry", () => {
    const links = nextLinks(renderToStaticMarkup(<ReadingOrder />));
    const last = links[links.length - 1];
    expect(last).toContain('href="/"');
    expect(last).toContain(">Back to the start</a>");
  });

  it("gives each entry one plain sentence, in order on the page", () => {
    const html = renderToStaticMarkup(<ReadingOrder />);
    let last = -1;
    for (const p of READING_ORDER) {
      const at = html.indexOf(`>${p.label}</a></h3>`);
      expect(at).toBeGreaterThan(last);
      expect(html).toContain(p.sentence);
      last = at;
    }
  });
});
