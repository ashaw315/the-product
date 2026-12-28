import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/build-first (PM-3-14): each planned task with its size and priority from
// the record, a vote per task counted in build-first, and the leading task with
// its vote count. The record and the store are mocked.

const counts: Record<string, number> = { "PM-3-2": 4, "PM-3-5": 1 };

vi.mock("@/lib/store", () => ({
  tally: async () => ({ total: Object.values(counts).reduce((a, b) => a + b, 0), choices: { ...counts } }),
}));
vi.mock("@/lib/spine", () => ({
  getRuns: async () => [{ number: 3, title: "Third", department: "Growth", lead: null, planned_at: null, built_at: null, shipped_at: null, researched: true, tasks: 3, release_notes: null }],
  getSpec: async () => ({
    tickets: [
      { id: "PM-3-2", title: "Open first", priority: "P0", estimate: "M", kind: "feature" },
      { id: "PM-3-5", title: "Was this clear", priority: "P0", estimate: "M", kind: "feature" },
      { id: "PM-9-9", title: "Not declared", priority: "P2", estimate: "L", kind: "feature" },
    ],
  }),
  getRoadmap: async () => [],
  getRoadmapItems: async () => [],
}));

const fakeSend = vi.fn(async (name: string, body?: { choice?: string }) => {
  if (name !== "build-first" || !body?.choice) throw new Error("bad vote");
  counts[body.choice] = (counts[body.choice] ?? 0) + 1;
  return { total: Object.values(counts).reduce((a, b) => a + b, 0), choices: { ...counts } };
});

import Page from "../app/app/build-first/page";
import { leaderOf, voteFor, votableTasks } from "../app/components/BuildFirst";

describe("/app/build-first", () => {
  it("lists each planned task with its size and priority from the record", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Open first");
    expect(html).toContain("P0");
    expect(html).toContain(">M<");
  });

  it("shows the leading task and its vote count", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Open first: 4 votes");
  });

  it("only offers a vote on tasks the collection declares", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).not.toContain("Not declared");
    expect(votableTasks([{ id: "PM-9-9", title: "x", priority: null, estimate: null, kind: null }])).toEqual([]);
  });

  it("counts one vote per press, raising the task's count by one", async () => {
    const before = counts["PM-3-5"];
    const after = await voteFor("PM-3-5", fakeSend as never);
    expect(fakeSend).toHaveBeenCalledWith("build-first", { choice: "PM-3-5" });
    expect(after.choices?.["PM-3-5"]).toBe(before + 1);
    const leader = leaderOf(
      [
        { id: "PM-3-2", title: "Open first", priority: "P0", estimate: "M", kind: null },
        { id: "PM-3-5", title: "Was this clear", priority: "P0", estimate: "M", kind: null },
      ],
      after,
    );
    expect(leader?.task.id).toBe("PM-3-2");
  });
});
