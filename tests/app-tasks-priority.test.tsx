import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/tasks/priority (PM-1-10): tickets grouped under P1 and P2, each with its
// size, and shipped or carried marked by words as well as by place.

const spine = { getRuns: vi.fn(), getSpec: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getRuns: () => spine.getRuns(),
  getSpec: (n: number) => spine.getSpec(n),
}));

import Priority from "../app/app/tasks/priority/page";

describe("/app/tasks/priority", () => {
  beforeEach(() => {
    spine.getRuns.mockResolvedValue([
      { number: 2, shipped_at: null },
      { number: 1, shipped_at: "2026-12-07T00:00:00Z" },
    ]);
    spine.getSpec.mockImplementation(async (n: number) =>
      n === 2
        ? { tickets: [{ id: "PM-2-1", title: "Search the roadmap", priority: "P1", estimate: "M", kind: null }, { id: "PM-2-2", title: "Tidy the footer", priority: "P2", estimate: "S", kind: null }] }
        : { tickets: [{ id: "PM-1-1", title: "Say it in one line", priority: "P1", estimate: "S", kind: null }] },
    );
  });

  it("groups tickets under P1 and P2 headings", async () => {
    const html = renderToStaticMarkup(await Priority());
    expect(html.indexOf("High · P1")).toBeLessThan(html.indexOf("Normal · P2"));
    expect(html.indexOf("Search the roadmap")).toBeLessThan(html.indexOf("Normal · P2"));
    expect(html.indexOf("Tidy the footer")).toBeGreaterThan(html.indexOf("Normal · P2"));
  });

  it("shows each ticket's size", async () => {
    const html = renderToStaticMarkup(await Priority());
    expect(html).toContain(">M<");
    expect(html).toContain(">S<");
  });

  it("marks shipped and carried or planned tickets with words", async () => {
    const html = renderToStaticMarkup(await Priority());
    expect(html).toContain("Sprint 1 · Shipped");
    expect(html).toContain("Sprint 2 · Planned");
  });
});
