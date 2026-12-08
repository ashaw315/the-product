import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Pricing from "../app/(spine)/pricing/page";
import Privacy from "../app/(spine)/privacy/page";
import Terms from "../app/(spine)/terms/page";
import { NAV_LINKS, SITE_MAP } from "../design/site-links";

// Pricing, privacy and terms: short, true, and reachable from the menu.

describe("pricing, privacy and terms", () => {
  it("says the beta is free and needs no account", () => {
    const html = renderToStaticMarkup(<Pricing />);
    expect(html).toContain("Free during beta.");
    expect(html).toContain('href="/app"');
  });

  it("says the product keeps no personal data", () => {
    const html = renderToStaticMarkup(<Privacy />);
    expect(html).toContain("We keep nothing about you.");
    expect(html).toContain("Counted without identity");
  });

  it("keeps the terms short", () => {
    expect(renderToStaticMarkup(<Terms />)).toContain("Terms of use.");
  });

  it("are linked from the menu and the footer", () => {
    expect(NAV_LINKS.map((l) => l.href)).toEqual(["/", "/pricing", "/changelog", "/org"]);
    const all = SITE_MAP.flatMap((g) => g.links.map((l) => l.href));
    for (const href of ["/app", "/pricing", "/privacy", "/terms", "/changelog"]) expect(all).toContain(href);
    expect(all).not.toContain("/glossary");
  });
});
