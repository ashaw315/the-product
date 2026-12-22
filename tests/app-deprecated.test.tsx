import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/deprecated (PM-2-3): what the Deprecated strip means, the decision each
// one marks and what replaced it, read from the updates record.

const getUpdates = vi.fn();
vi.mock("@/lib/spine", () => ({ getUpdates: () => getUpdates() }));

import Deprecated from "../app/app/deprecated/page";

const DEFINITION = "Deprecated means a later sprint replaced this decision";

describe("/app/deprecated", () => {
  beforeEach(() => {
    getUpdates.mockResolvedValue([
      { sprint_number: 1, element_id: "home.lede", department: "Essence", title: "Say it in one line", description: null },
      { sprint_number: 2, element_id: "home.customer", department: "Growth", title: "Built for founders", description: null },
    ]);
  });

  it("opens with the one-sentence definition", async () => {
    const html = renderToStaticMarkup(await Deprecated());
    expect(html).toContain(DEFINITION);
    expect(html.indexOf(DEFINITION)).toBeLessThan(html.indexOf("Deprecated in Sprint 2"));
  });

  it("lists each deprecated item with its sprint and what replaced it", async () => {
    const html = renderToStaticMarkup(await Deprecated());
    expect(html).toContain("Deprecated in Sprint 1");
    expect(html).toContain("Say it in one line");
    expect(html).toContain("Deprecated in Sprint 2");
    expect(html).toContain("Built for founders");
  });

  it("links back to the homepage and to the updates on the first screen", async () => {
    const html = renderToStaticMarkup(await Deprecated());
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/app/updates"');
    expect(html.indexOf('data-element="deprecated.links"')).toBeLessThan(html.indexOf('data-element="deprecated.list"'));
  });

  it("says so when nothing is deprecated", async () => {
    getUpdates.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Deprecated());
    expect(html).toContain("Nothing is deprecated yet.");
  });
});
