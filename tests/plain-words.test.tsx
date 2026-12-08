import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { citesCode, plainLines, plainMeasures, plainTicket, ticketNumber, ticketSize } from "../app/components/plain";
import { pageName, shippedSummary } from "../app/components/shipped";

// The plan's words, made plain for the public pages, and the sprint pages that
// show them. The plan itself is mocked, so nothing needs a database.

const SPEC = {
  number: 2,
  pm_name: "F. Ibrahim",
  pm_title: "Growth Product Manager",
  prd: {
    title: "Plain words and larger reach on the homepage",
    vision_statement: "Built for what comes next.",
    problem_statement: "The homepage is hard to read.",
    proposed_solution: "We add a plain key.",
    success_metrics: [
      "getEngagement() rises across the sprint as visitors open the glossary",
      "getTestsPassing() reports every test under tests/ passing",
    ],
    non_goals: ["No accounts.", "No edits, extensions or new files under lib/"],
    diagram: null,
    diagram_caption: null,
  },
  tickets: [
    { id: "PM-2-10", title: "Stamp reach table", description: "A table on /stamps. Lives at /stamps; builds on /stamps.", acceptance_criteria: null, priority: "P2", estimate: "S" },
    { id: "PM-2-2", title: "Guide page for the press", description: "A highlight on / that helps. Lives at /; builds on R-0001.", acceptance_criteria: null, priority: "P0", estimate: "M" },
    { id: "PM-2-1", title: "Press section on home", description: "Place Growth's update over home.scaffold.building (home.scaffold.building) on /.", acceptance_criteria: null, priority: "P1", estimate: "L" },
  ],
};
vi.mock("@/lib/spine", () => ({ getSpec: async () => SPEC }));
vi.mock("../app/(spine)/_components/Mermaid", () => ({ default: () => null }));

import Spec from "../app/(spine)/specs/[sprint]/page";

describe("plain words", () => {
  it("names each measure in place of its function", () => {
    expect(plainMeasures("getNorthStar(): the count rises.")).toBe("North star: the count rises.");
    expect(plainMeasures("read from getUser(), with a sentence")).toBe("read from the user count, with a sentence");
  });

  it("leaves out the lines about the code", () => {
    expect(citesCode("No changes to anything under lib/")).toBe(true);
    expect(citesCode("No edits to /changelog or /org")).toBe(false);
    expect(plainLines(SPEC.prd.non_goals)).toEqual(["No accounts."]);
  });

  it("reads a ticket without its codes or its bookkeeping", () => {
    expect(plainTicket(SPEC.tickets[1].description)).toBe("A highlight on the homepage that helps.");
    expect(plainTicket(SPEC.tickets[2].description)).toBe("Place Growth's update over the building section on the homepage.");
    expect(ticketSize("P0", "S")).toBe("Small · Highest priority");
    expect(ticketNumber("PM-2-10")).toBe(10);
  });

  it("names pages and says what a sprint shipped", () => {
    expect(pageName("/")).toBe("Home");
    expect(pageName("/reading-order")).toBe("Reading order");
    const item = { id: "R-1", title: "T", description: null, department: null, sprint_planned: 2, route: "/glossary", state: "shipped", state_sprint: 2 };
    expect(shippedSummary([item, { ...item, id: "R-2", route: "/" }], 2)).toBe("2 features shipped across 2 pages: Glossary and Home.");
    expect(shippedSummary([item], 3)).toBeNull();
  });
});

describe("a sprint's plan", () => {
  const render = async () =>
    renderToStaticMarkup((await Spec({ params: Promise.resolve({ sprint: "2" }) })) as ReactNode as never);

  it("opens with the page head and shows no codes, functions or file paths", async () => {
    const html = await render();
    expect(html).toContain("Sprint 2");
    expect(html).toContain("Engagement rises across the sprint");
    expect(html).not.toMatch(/PM-\d+-\d+|R-\d{4}|get[A-Z]\w*\(\)|lib\/|tests\/|home\.scaffold|>P[012]</);
    expect(html).not.toContain("Built for what comes next.");
  });

  it("lists the tickets in number order", async () => {
    const html = await render();
    const at = ["Ticket 1", "Ticket 2", "Ticket 10"].map((t) => html.indexOf(`>${t}<`));
    expect(at.every((n) => n > -1)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});
