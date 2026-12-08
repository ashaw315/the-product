import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The clarity vote on the first visit page: Yes and No, counted in the
// first-visit-clear collection, with the main action Send my answer.

const tally = vi.fn(async (_name: string) => ({ total: 4, choices: { Yes: 3, No: 1 } }));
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

import FirstVisit from "../app/first-visit/page";
import collections from "../app/collections.json";

describe("the first visit vote", () => {
  it("offers Yes and No and holds the main action, Send my answer", async () => {
    const html = renderToStaticMarkup(await FirstVisit());
    expect(html).toContain('data-element="first-visit.vote"');
    expect(html).toContain('value="Yes"');
    expect(html).toContain('value="No"');
    expect(html).toContain("Send my answer");
    expect(html).toContain('data-action="main"');
  });

  it("reads its counts from the first-visit-clear collection", async () => {
    tally.mockClear();
    const html = renderToStaticMarkup(await FirstVisit());
    expect(tally).toHaveBeenCalledWith("first-visit-clear");
    expect(html).toContain(">3</dd>");
  });

  it("is a capped choice collection that stores no free text", () => {
    const c = (collections.collections as Record<string, { kind: string; choices: string[]; cap: number }>)[
      "first-visit-clear"
    ];
    expect(c.kind).toBe("choice");
    expect(c.choices).toEqual(["Yes", "No"]);
    expect(c.cap).toBeGreaterThan(0);
  });
});
