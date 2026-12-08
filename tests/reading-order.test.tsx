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

  it("gives each entry one plain sentence, in order on the page", () => {
    const html = renderToStaticMarkup(<ReadingOrder />);
    let last = -1;
    for (const p of READING_ORDER) {
      const at = html.indexOf(`>${p.label}</p>`);
      expect(at).toBeGreaterThan(last);
      expect(html).toContain(p.sentence);
      last = at;
    }
  });
});
