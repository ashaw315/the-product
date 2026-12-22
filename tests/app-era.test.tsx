import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/era (PM-2-17): the era's role model, mission and three practices, as the
// record gives them. The mission is shown exactly as the record has it, and no
// role model is named that the record does not name. The record is mocked.

const getRoleModels = vi.fn();
vi.mock("@/lib/spine", () => ({ getRoleModels: () => getRoleModels() }));

import Era from "../app/app/era/page";

const MISSION = "Ship every week, and show every decision it makes.";
const PRACTICES = ["Publish every decision with its reason.", "Release on the same day each week.", "Keep every page on the record."];

describe("/app/era", () => {
  beforeEach(() => {
    getRoleModels.mockResolvedValue([
      { era: 2, sprint_number: 4, name: "Older model", nominated_by: "Growth", reason: "", mission: "Old mission.", practices: [], nominations: [] },
      { era: 3, sprint_number: 8, name: "GOV.UK", nominated_by: "Essence", reason: "", mission: MISSION, practices: PRACTICES, nominations: [] },
    ]);
  });

  it("names the era's role model from the record", async () => {
    const html = renderToStaticMarkup(await Era());
    expect(html).toContain("Role model: GOV.UK");
    expect(html).not.toContain("Older model");
  });

  it("shows the mission exactly as the record gives it", async () => {
    const html = renderToStaticMarkup(await Era());
    expect(html).toContain(`class="heading">${MISSION}`);
    expect(html).toContain("Mission");
  });

  it("lists the three practices, each in its own tile", async () => {
    const html = renderToStaticMarkup(await Era());
    expect(html.match(/data-element="era\.practice-\d"/g)?.length).toBe(3);
    for (const p of PRACTICES) expect(html).toContain(p);
    expect(html.indexOf("Practice 1")).toBeLessThan(html.indexOf("Practice 3"));
  });

  it("says so when no role model is chosen yet", async () => {
    getRoleModels.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Era());
    expect(html).toContain("The role model is not chosen yet.");
  });
});
