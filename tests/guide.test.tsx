import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The guide to the press at /guide: three sentences, the count in one of them,
// and a link back to the product. The feature store is mocked, and the motion
// toolbox is replaced by plain wrappers, so nothing needs a browser or a database.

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

import Guide from "../app/guide/page";

async function render() {
  return renderToStaticMarkup(await Guide());
}

describe("the guide to the press", () => {
  beforeEach(() => {
    tally.mockReset();
    tally.mockResolvedValue({ total: 42 });
  });

  it("says what the product is, what the action does, and what the count means", async () => {
    const html = await render();
    expect(html).toContain("The product is a web application, built in public one sprint at a time.");
    expect(html).toContain("Each press adds one to a shared count, so the product shows how many people have pressed it.");
    expect(html).toContain("The count is the number of presses so far, and it stands at 42.");
  });

  it("reads the press count from the press-count collection", async () => {
    await render();
    expect(tally).toHaveBeenCalledWith("press-count");
  });

  it("keeps to three sentences of body text and no more than three headings", async () => {
    const html = await render();
    const sentences = ["guide.what", "guide.action", "guide.count"].map((id) =>
      html.match(new RegExp(`data-element="${id}"[^>]*>([^<]*)</p>`))?.[1],
    );
    expect(sentences.every((s) => typeof s === "string" && s.length > 0)).toBe(true);
    expect((html.match(/<h[1-6]\b/g) ?? []).length).toBeLessThanOrEqual(3);
  });

  it("links back to the product", async () => {
    const html = await render();
    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>Back to the product<\/a>/);
  });

  it("uses no accent color", async () => {
    const html = await render();
    expect(html).not.toContain("--era-accent");
  });

  it("still reads with zero presses when the store can't be reached", async () => {
    tally.mockRejectedValue(new Error("DATABASE_URL is not set"));
    const html = await render();
    expect(html).toContain("it stands at 0.");
  });
});
