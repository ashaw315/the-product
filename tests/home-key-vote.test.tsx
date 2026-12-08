import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The clear answers vote on the homepage: it sits below the plain key, offers
// Yes and No, and counts its answers in the home-key-clear collection.

const tally = vi.fn(async (_name: string) => ({ total: 0, choices: { Yes: 0, No: 0 } }));
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));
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
import collections from "../app/collections.json";

describe("the clear answers vote on the homepage", () => {
  it("sits below the plain key and offers Yes and No", async () => {
    const html = renderToStaticMarkup(await Home());
    expect(html).toContain('data-element="home.key.vote"');
    expect(html.indexOf('data-element="home.key"')).toBeLessThan(html.indexOf('data-element="home.key.vote"'));
    expect(html).toContain('value="Yes"');
    expect(html).toContain('value="No"');
    expect(html).toContain("Send my answer");
  });

  it("counts its answers in the home-key-clear collection", async () => {
    tally.mockClear();
    renderToStaticMarkup(await Home());
    expect(tally).toHaveBeenCalledWith("home-key-clear");
    const c = (collections.collections as Record<string, { kind: string; cap: number }>)["home-key-clear"];
    expect(c.kind).toBe("choice");
    expect(c.cap).toBeGreaterThan(0);
  });
});
