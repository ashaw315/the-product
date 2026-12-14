import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/cuts (PM-1-14): each item set aside with one reason, read from the
// record; the count of the sprint's cuts in a tile; 'Nothing cut yet' when none.

const getCarriedItems = vi.fn();
vi.mock("@/lib/spine", () => ({ getCarriedItems: () => getCarriedItems() }));

import Cuts from "../app/app/cuts/page";

describe("/app/cuts", () => {
  it("lists what the sprint set aside, with a reason for each", async () => {
    getCarriedItems.mockResolvedValue([
      { sprint_number: 4, title: "Carry over the cuts page", department: "Essence" },
      { sprint_number: 4, title: "Explain the checks", department: "Growth" },
      { sprint_number: 3, title: "Older cut", department: "Brand" },
    ]);
    const html = renderToStaticMarkup(await Cuts());
    expect(html).toContain("Carry over the cuts page");
    expect(html).toContain("Explain the checks");
    expect(html).toContain("Set aside in Sprint 4");
    expect(html).not.toContain("Older cut");
    expect(html).toContain('data-element="cuts.count"');
    expect(html).toContain(">2<");
  });

  it("says 'Nothing cut yet' when the record has no cuts", async () => {
    getCarriedItems.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Cuts());
    expect(html).toContain("Nothing cut yet");
  });
});
