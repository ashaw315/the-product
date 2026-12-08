import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The clarity vote on the glossary: Yes and No, counted in the glossary-clear
// collection, with the main action Send my answer. The store is mocked.

const tally = vi.fn(async (_name: string) => ({ total: 3, choices: { Yes: 2, No: 1 } }));
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));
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

import Glossary from "../app/glossary/page";
import collections from "../app/collections.json";

describe("the glossary vote", () => {
  it("offers Yes and No and holds the main action, Send my answer", async () => {
    const html = renderToStaticMarkup(await Glossary());
    expect(html).toContain('data-element="glossary.vote"');
    expect(html).toContain('value="Yes"');
    expect(html).toContain('value="No"');
    expect(html).toContain("Send my answer");
    expect(html).toContain('data-action="main"');
  });

  it("reads the counts from the glossary-clear collection", async () => {
    tally.mockClear();
    const html = renderToStaticMarkup(await Glossary());
    expect(tally).toHaveBeenCalledWith("glossary-clear");
    expect(html).toContain(">2</dd>");
    expect(html).toContain(">1</dd>");
  });

  it("declares a capped choice collection that stores no free text", () => {
    const c = (collections.collections as Record<string, { kind: string; choices: string[]; cap: number }>)[
      "glossary-clear"
    ];
    expect(c.kind).toBe("choice");
    expect(c.choices).toEqual(["Yes", "No"]);
    expect(c.cap).toBeGreaterThan(0);
  });
});
