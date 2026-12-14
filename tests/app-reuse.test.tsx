import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/reuse (PM-1-3): every existing route with one plain line on what it is
// for, and each feature store collection with its current count of entries.

const tally = vi.fn();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));

import Reuse from "../app/app/reuse/page";
import declared from "../app/collections.json";

describe("/app/reuse", () => {
  beforeEach(() => {
    tally.mockReset();
    tally.mockImplementation(async (name: string) => (name === "press-count" ? { total: 3 } : { total: 0 }));
  });

  it("lists the existing routes with one line each", async () => {
    const html = renderToStaticMarkup(await Reuse());
    expect(html).toContain('href="/changelog"');
    expect(html).toContain("Every release, newest first, with its notes.");
    expect(html).toContain('href="/app/core"');
  });

  it("lists each collection with its current count", async () => {
    const html = renderToStaticMarkup(await Reuse());
    for (const c of Object.values(declared.collections)) expect(html).toContain(c.label);
    expect(html).toContain("3 entries kept");
  });

  it("shows 'Nothing kept yet' for a collection with no entries", async () => {
    const html = renderToStaticMarkup(await Reuse());
    expect(html).toContain("Nothing kept yet");
  });

  it("keeps the page up when the store cannot be read", async () => {
    tally.mockRejectedValue(new Error("down"));
    const html = renderToStaticMarkup(await Reuse());
    expect(html).toContain("Nothing kept yet");
  });
});
