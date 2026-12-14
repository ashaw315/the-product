import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/releases/latest (PM-1-11): the latest release's notes in full, what it
// shipped, and a link to its evidence; before any release, the first is coming.

const spine = { getReleaseNotes: vi.fn(), getRoadmapItems: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getReleaseNotes: () => spine.getReleaseNotes(),
  getRoadmapItems: () => spine.getRoadmapItems(),
}));

import Latest from "../app/app/releases/latest/page";

describe("/app/releases/latest", () => {
  beforeEach(() => {
    spine.getReleaseNotes.mockResolvedValue([
      { number: 4, title: "Sprints you can open", vision: "Vision.", release_notes: "Full notes for sprint four, in one piece." },
      { number: 3, title: "Older", vision: "Older vision.", release_notes: "Older notes." },
    ]);
    spine.getRoadmapItems.mockResolvedValue([
      { id: "R-9", title: "Open a sprint", description: null, department: "Growth", sprint_planned: 4, route: "/app", state: "shipped", state_sprint: 4 },
    ]);
  });

  it("shows the latest release's notes in full", async () => {
    const html = renderToStaticMarkup(await Latest());
    expect(html).toContain("Sprints you can open");
    expect(html).toContain("Full notes for sprint four, in one piece.");
    expect(html).not.toContain("Older notes.");
  });

  it("lists what it shipped and links to the evidence for that release", async () => {
    const html = renderToStaticMarkup(await Latest());
    expect(html).toContain("Open a sprint");
    expect(html).toContain('href="/evidence/4"');
  });

  it("says the first release is coming before any release", async () => {
    spine.getReleaseNotes.mockResolvedValue([]);
    const html = renderToStaticMarkup(await Latest());
    expect(html).toContain("The first release is coming.");
  });
});
