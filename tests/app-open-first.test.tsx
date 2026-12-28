import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/open-first (PM-3-2): one heading and one large button to the newest
// built page, a press counted in open-first, and the count in plain words.
// The roadmap, the store and the browser's send are mocked.

vi.mock("@/lib/spine", () => ({
  getRoadmapItems: async () => [
    { id: "a", title: "Old page", description: null, department: "Growth", sprint_planned: 1, route: "/app/glance", state: "built", state_sprint: 1 },
    { id: "b", title: "New page", description: null, department: "Growth", sprint_planned: 3, route: "/app/start", state: "shipped", state_sprint: 3 },
    { id: "c", title: "Not built", description: null, department: "Growth", sprint_planned: 4, route: "/app/x", state: "planned", state_sprint: 4 },
  ],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
}));

const tallyMock = vi.fn<(name: string) => Promise<{ total: number }>>();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tallyMock(name) }));

// A fake feature store behind the browser's send.
let stored = 0;
const fakeSend = vi.fn(async (name: string) => {
  if (name !== "open-first") throw new Error("wrong collection");
  stored += 1;
  return { total: stored };
});

import Page from "../app/app/open-first/page";
import { pressOpen, pressesSentence } from "../app/components/OpenFirst";

describe("/app/open-first", () => {
  beforeEach(() => {
    stored = 4;
    tallyMock.mockResolvedValue({ total: 4 });
    fakeSend.mockClear();
  });

  it("shows one heading and one button to the newest built page", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Open the newest work");
    expect(html).toContain('href="/app/start"');
    expect(html).toContain("Open New page");
    expect(html).not.toContain('href="/app/x"');
    expect(html).toContain("4 presses so far.");
  });

  it("counts a press: the total rises by one", async () => {
    const before = stored;
    const after = await pressOpen(fakeSend);
    expect(fakeSend).toHaveBeenCalledWith("open-first", {});
    expect(after.total).toBe(before + 1);
    expect(pressesSentence(after.total)).toBe("5 presses so far.");
  });
});
