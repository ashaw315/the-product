import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/updates (PM-1-15): every update placed over an earlier decision, with
// its sprint, its department and its new text, the page it replaced beneath,
// newest first.

const getUpdates = vi.fn();
vi.mock("@/lib/spine", () => ({ getUpdates: () => getUpdates() }));

import Updates from "../app/app/updates/page";

describe("/app/updates", () => {
  beforeEach(() => {
    getUpdates.mockResolvedValue([
      { sprint_number: 1, element_id: "home.lede", department: "Essence", title: "Say it in one line", description: "The lede is one line now." },
      { sprint_number: 3, element_id: "app.week", department: "Growth", title: "Show the week first", description: null },
    ]);
  });

  it("shows each entry's sprint, department and new text", async () => {
    const html = renderToStaticMarkup(await Updates());
    expect(html).toContain("Update · Sprint 1 · Essence");
    expect(html).toContain("Say it in one line");
    expect(html).toContain("The lede is one line now.");
    expect(html).toContain("Update · Sprint 3 · Growth");
  });

  it("keeps the original beneath each update", async () => {
    const html = renderToStaticMarkup(await Updates());
    expect(html).toContain("Replaced on Home");
    expect(html).toContain("Replaced on The product");
    expect(html.indexOf("Say it in one line")).toBeLessThan(html.indexOf("Replaced on Home"));
  });

  it("orders entries newest first", async () => {
    const html = renderToStaticMarkup(await Updates());
    expect(html.indexOf("Show the week first")).toBeLessThan(html.indexOf("Say it in one line"));
  });

  it("says so when there are no updates", async () => {
    getUpdates.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Updates());
    expect(html).toContain("No updates yet.");
  });
});
