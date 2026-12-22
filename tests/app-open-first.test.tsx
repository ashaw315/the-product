import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/open-first (PM-2-4): one large button to the newest shipped page. Its
// press is counted in the open-first collection, and the count is shown in
// plain words. The store and the roadmap are mocked.

const getRoadmapItems = vi.fn();
vi.mock("@/lib/spine", () => ({ getRoadmapItems: () => getRoadmapItems() }));
const tally = vi.fn();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));

import OpenFirstPage from "../app/app/open-first/page";
import { pressOpenFirst } from "../app/components/OpenFirst";

const ITEMS = [
  { id: "PM-1-1", title: "Old thing", description: null, department: "Essence", sprint_planned: 1, route: "/app/answers", state: "shipped", state_sprint: 1 },
  { id: "PM-2-1", title: "Plain answers", description: null, department: "Essence", sprint_planned: 2, route: "/app/answers", state: "shipped", state_sprint: 2 },
  { id: "PM-2-9", title: "Share", description: null, department: "Growth", sprint_planned: 2, route: "/app/share", state: "planned", state_sprint: 2 },
];

describe("/app/open-first", () => {
  beforeEach(() => {
    getRoadmapItems.mockResolvedValue(ITEMS);
    tally.mockResolvedValue({ total: 3 });
  });

  it("links one large button to the newest shipped page", async () => {
    const html = renderToStaticMarkup(await OpenFirstPage());
    expect(html).toContain('href="/app/answers"');
    expect(html).toContain("Open Plain answers");
    expect(html.match(/class="button"/g)?.length).toBe(1);
  });

  it("shows the count of presses in plain words", async () => {
    const html = renderToStaticMarkup(await OpenFirstPage());
    expect(html).toContain("Pressed 3 times so far.");
    expect(tally).toHaveBeenCalledWith("open-first");
  });

  it("counts a press: the count rises by one and the visitor goes on", async () => {
    let total = 3;
    const press = vi.fn(async () => ({ total: ++total }));
    const go = vi.fn();
    await pressOpenFirst(press, "/app/answers", go);
    expect(press).toHaveBeenCalledWith("open-first");
    expect(total).toBe(4);
    expect(go).toHaveBeenCalledWith("/app/answers");
  });

  it("still goes on when the press does not count", async () => {
    const go = vi.fn();
    await expect(pressOpenFirst(async () => { throw new Error("down"); }, "/app/answers", go)).rejects.toThrow("down");
    expect(go).toHaveBeenCalledWith("/app/answers");
  });
});
