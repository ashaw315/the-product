import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/review-plan (PM-3-15): the current plan's tickets from the record, a Ready
// action and a Needs a change action with a fixed list of reasons, each counted
// in plan-review. No free text. The record and the store are mocked.

const counts: Record<string, number> = { Ready: 2, "Needs change: Wrong priority": 3 };

vi.mock("@/lib/store", () => ({
  tally: async () => ({ total: 5, choices: { ...counts } }),
}));
vi.mock("@/lib/spine", () => ({
  getRuns: async () => [{ number: 3, title: "Third", department: "Growth", lead: null, planned_at: null, built_at: null, shipped_at: null, researched: true, tasks: 1, release_notes: null }],
  getSpec: async () => ({ tickets: [{ id: "PM-3-15", title: "Review the plan", priority: "P1", estimate: "M", kind: "feature" }] }),
  getRoadmap: async () => [],
  getRoadmapItems: async () => [],
}));

const fakeSend = vi.fn(async (name: string, body?: { choice?: string }) => {
  if (name !== "plan-review" || !body?.choice) throw new Error("bad mark");
  counts[body.choice] = (counts[body.choice] ?? 0) + 1;
  return { total: 0, choices: { ...counts } };
});

import Page from "../app/app/review-plan/page";
import { markChoice, markPlan, reviewCounts, REASONS } from "../app/components/PlanReview";

describe("/app/review-plan", () => {
  it("shows the current plan's tickets with their priority and size from the record", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Review the plan");
    expect(html).toContain("P1");
  });

  it("offers both actions: Ready, and Needs a change with its fixed reasons", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain(">Ready</button>");
    expect(html).toContain("Needs a change");
    for (const r of REASONS) expect(html).toContain(r);
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<textarea");
  });

  it("counts a Ready mark and a reason mark, and the totals match the stored counts", async () => {
    await markPlan(null, fakeSend as never);
    expect(fakeSend).toHaveBeenLastCalledWith("plan-review", { choice: "Ready" });
    await markPlan("Missing test", fakeSend as never);
    expect(fakeSend).toHaveBeenLastCalledWith("plan-review", { choice: "Needs change: Missing test" });
    const totals = reviewCounts({ total: 0, choices: { ...counts } });
    expect(totals.ready).toBe(counts.Ready);
    expect(totals.needsChange).toBe(
      REASONS.reduce((sum, r) => sum + (counts[markChoice(r)] ?? 0), 0),
    );
  });
});
