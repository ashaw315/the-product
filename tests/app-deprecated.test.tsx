import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/deprecated (PM-3-1): one plain sentence on what Deprecated means, then
// each replaced decision from the updates record. The record is mocked.

vi.mock("@/lib/spine", () => ({
  getUpdates: async () => [
    { sprint_number: 1, element_id: "app.side", department: "Brand", title: "A first sidebar", description: null },
    { sprint_number: 2, element_id: "home.strip", department: "Essence", title: "A plain strip", description: null },
  ],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
}));

import Deprecated from "../app/app/deprecated/page";

describe("/app/deprecated", () => {
  it("opens with one plain sentence that defines Deprecated", async () => {
    const html = renderToStaticMarkup(await Deprecated());
    expect(html).toContain("Deprecated means a decision was replaced by a newer one, and the old one stays on the record.");
    expect(html.indexOf("Deprecated means")).toBeLessThan(html.indexOf("Replaced on"));
  });

  it("lists each replaced item with its sprint and its replacement, newest first", async () => {
    const html = renderToStaticMarkup(await Deprecated());
    expect(html).toContain("Replaced by: A plain strip");
    expect(html.indexOf("Sprint 2")).toBeLessThan(html.indexOf("Sprint 1"));
  });

  it("links back to the homepage and to the updates on the first screen", async () => {
    const html = renderToStaticMarkup(await Deprecated());
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/app/updates"');
  });
});
