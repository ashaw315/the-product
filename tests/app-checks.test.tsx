import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/checks (PM-1-21): each sprint's number of checks and what moved on, both
// read from the record; the current sprint marked; one plain line when empty.

const spine = { getRuns: vi.fn(), getEvidence: vi.fn(), getCarriedItems: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRuns: () => spine.getRuns(),
  getEvidence: (n: number) => spine.getEvidence(n),
  getCarriedItems: () => spine.getCarriedItems(),
}));

import Checks from "../app/app/checks/page";

describe("/app/checks", () => {
  beforeEach(() => {
    spine.getRuns.mockResolvedValue([
      { number: 2, title: "Second" },
      { number: 1, title: "First" },
    ]);
    spine.getEvidence.mockImplementation(async (n: number) => ({
      checks: n === 2 ? [{ name: "a", passing: true }, { name: "b", passing: true }, { name: "c", passing: true }] : [{ name: "a", passing: true }],
    }));
    spine.getCarriedItems.mockResolvedValue([{ sprint_number: 2, title: "Carry the cuts page", department: "Essence" }]);
  });

  it("shows each sprint's number of checks, read from the record", async () => {
    const html = renderToStaticMarkup(await Checks());
    expect(html).toContain("3 checks");
    expect(html).toContain("1 check");
    expect(html).toContain("Sprint 2");
    expect(html).not.toContain("(current)");
    expect(html).toContain("Current");
  });

  it("shows what moved on to the next sprint", async () => {
    const html = renderToStaticMarkup(await Checks());
    expect(html).toContain("Moved on: Carry the cuts page");
    expect(html).toContain("Nothing moved on");
  });

  it("says so in one line when the record is empty", async () => {
    spine.getRuns.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Checks());
    expect(html).toContain("No sprints on record yet.");
  });
});
