import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/sprints/timeline (PM-1-9): every sprint in order, one line each, with
// its lead and whether it shipped or was carried; pilot weeks after the sprints,
// marked as archive; one plain line when the record is empty.

const getRuns = vi.fn();
vi.mock("@/lib/spine", () => ({ getRuns: () => getRuns() }));

// The pilot ledger is read from disk; the test reads the real files by default
// and can make the directory empty to show the empty record.
const fsActual = await vi.importActual<typeof import("node:fs/promises")>("node:fs/promises");
const readdir = vi.fn(fsActual.readdir);
vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return { ...actual, readdir: (...args: any[]) => readdir(...args) };
});

import Timeline from "../app/app/sprints/timeline/page";

describe("/app/sprints/timeline", () => {
  beforeEach(() => {
    readdir.mockImplementation(fsActual.readdir);
    getRuns.mockResolvedValue([
      { number: 3, title: "Find anything", department: "Essence", lead: "Nadia", shipped_at: null },
      { number: 2, title: "Sprints you can open", department: "Growth", lead: null, shipped_at: "2026-12-08T17:38:00Z" },
      { number: 1, title: "The first", department: "Brand", lead: null, shipped_at: null },
    ]);
  });

  it("lists sprints in order with the lead and the status", async () => {
    const html = renderToStaticMarkup(await Timeline());
    expect(html.indexOf("The first")).toBeLessThan(html.indexOf("Sprints you can open"));
    expect(html.indexOf("Sprints you can open")).toBeLessThan(html.indexOf("Find anything"));
    expect(html).toContain("Led by Nadia");
    expect(html).toContain(">Shipped<");
    expect(html).toContain(">Carried<");
    expect(html).toContain(">Planned<");
  });

  it("lists the pilot weeks after the sprints, marked as archive", async () => {
    const html = renderToStaticMarkup(await Timeline());
    expect(html).toContain("Pilot week 1");
    expect(html).toContain("Archive");
    expect(html.indexOf("Find anything")).toBeLessThan(html.indexOf("Pilot week 1"));
  });

  it("shows one plain line for an empty record", async () => {
    getRuns.mockResolvedValue([]);
    readdir.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Timeline());
    expect(html).toContain("No sprints on record yet.");
  });
});
