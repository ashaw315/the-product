import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The rebalance of the guide: the body is set at the page's body scale rather
// than the small label size, there is room above the button row, and each
// button is filled in cobalt with the ground color on its text.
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

  it("gives the button row generous space above it", async () => {
    const html = renderToStaticMarkup(await Guide());
    expect(html).toMatch(/data-element="guide\.path"[^>]*margin:calc\(var\(--space\) \* 2\) 0 0/);
  });

  it("keeps Press as the single solid cobalt button", async () => {
    const html = renderToStaticMarkup(await Guide());
    const press = html.match(/<a[^>]*>Press<\/a>/)?.[0] ?? "";
    expect(press).toContain("background:var(--era-accent)");
    expect(press).toContain("color:var(--era-ground)");
    for (const label of ["Explain", "Home"]) {
      const link = html.match(new RegExp(`<a[^>]*>${label}</a>`))?.[0] ?? "";
      expect(link, label).not.toContain("background:var(--era-accent)");
    }
  });

  it("gives Explain and Home a quiet nav-strip fill with cobalt text", async () => {
    const html = renderToStaticMarkup(await Guide());
    for (const label of ["Explain", "Home"]) {
      const link = html.match(new RegExp(`<a[^>]*>${label}</a>`))?.[0] ?? "";
      expect(link, label).toContain("background:var(--era-second)");
      expect(link, label).toContain("color:var(--era-accent)");
    }
  });
});
