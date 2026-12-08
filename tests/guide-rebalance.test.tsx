import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The rebalance of the guide: the body is set at the page's body scale rather
// than the small label size, and the steps are the product's own buttons:
// Press solid, the other two quiet.
// The store is mocked, so no database is needed.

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

describe("the guide after its rebalance", () => {
  it("sets the body at the body scale, not the label size", async () => {
    const html = renderToStaticMarkup(await Guide());
    const body = html.match(/<div data-element="guide\.body"[^>]*>/)?.[0] ?? "";
    expect(body).toBeTruthy();
    expect(body).not.toContain('class="label"');
  });

  it("keeps the three body sentences in place", async () => {
    const html = renderToStaticMarkup(await Guide());
    const body = html.slice(html.indexOf('data-element="guide.body"'), html.indexOf('data-element="guide.path"'));
    expect(body.match(/<p[ >]/g)?.length).toBe(3);
  });

  it("sets the steps as the product's own button row, with no inline styles", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html).toMatch(/<ol data-element="guide\.path" class="actions"/);
    expect(html).not.toContain("style=");
  });

  it("keeps the press as the single solid button", async () => {
    const html = renderToStaticMarkup(await Guide());
    const press = html.match(/<a[^>]*>Go to the press<\/a>/)?.[0] ?? "";
    expect(press).toContain('class="button"');
    for (const label of ["What the count means", "Where to read next"]) {
      const link = html.match(new RegExp(`<a[^>]*>${label}</a>`))?.[0] ?? "";
      expect(link, label).not.toContain('class="button"');
    }
  });

  it("sets the other two steps as quiet buttons", async () => {
    const html = renderToStaticMarkup(await Guide());
    for (const label of ["What the count means", "Where to read next"]) {
      const link = html.match(new RegExp(`<a[^>]*>${label}</a>`))?.[0] ?? "";
      expect(link, label).toContain('class="button button-quiet"');
    }
  });
});
