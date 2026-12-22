import { describe, it, expect } from "vitest";
import { stagesOf } from "../app/components/Workspace";

// The run's Build stage counts the features built or shipped in that sprint,
// never one set aside, so it agrees with what shipped.

const item = (id: string, state: string, state_sprint: number) => ({
  id,
  title: id,
  description: null,
  department: "Growth",
  sprint_planned: 2,
  route: "/app",
  state,
  state_sprint,
});

describe("stagesOf", () => {
  it("counts only the features built or shipped in the sprint", () => {
    const run = { number: 2, researched: true, planned_at: "2026-12-22", built_at: "2026-12-22", shipped_at: "2026-12-22", tasks: 17, department: "Growth", title: "The newest work" };
    const items = [item("R-1", "shipped", 2), item("R-2", "shipped", 2), item("R-3", "carried", 2), item("R-4", "carried", 2), item("R-5", "shipped", 1)];
    const build = stagesOf(run as never, items).find((s) => s.name === "Build")!;
    expect(build.did).toBe("Built 2 features and checked every page.");
  });
});
