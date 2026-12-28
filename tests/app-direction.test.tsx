import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/direction (PM-3-13): four fixed directions as buttons, the tally of each
// from the direction collection, no free text, and the era's role model beside
// them. The store and the record are mocked.

vi.mock("@/lib/store", () => ({
  tally: async () => ({ total: 5, choices: { "Ship faster": 3, "Explain every decision": 2 } }),
}));
vi.mock("@/lib/spine", () => ({
  getRoleModels: async () => [{ era: 2, sprint_number: 3, name: "GOV.UK", nominated_by: "x", reason: "x", mission: "x", practices: [], nominations: [] }],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
}));

import Page from "../app/app/direction/page";

const DIRECTIONS = ["Listen to more users", "Ship faster", "Explain every decision", "Reach more founders"];

describe("/app/direction", () => {
  it("lists every fixed direction as a button, in plain words", async () => {
    const html = renderToStaticMarkup(await Page());
    for (const d of DIRECTIONS) expect(html).toContain(`>${d}</button>`);
    expect(html.match(/<button/g)?.length).toBe(4);
  });

  it("shows the tally of each direction from the stored counts", async () => {
    const html = renderToStaticMarkup(await Page());
    const ship = html.slice(html.indexOf("Ship faster</button>"));
    expect(ship.slice(0, 600)).toContain(">3<");
  });

  it("accepts no free text", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<textarea");
  });

  it("shows the era's role model beside the choices", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain('data-element="direction.role-model"');
    expect(html).toContain("GOV.UK");
  });
});
