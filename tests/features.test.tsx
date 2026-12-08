import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The features page: every feature that has shipped, read live from the
// roadmap, with the page it lives on and a link to it; then the features still
// being built. The roadmap is mocked, so nothing needs a database.

const ITEMS = [
  { id: "R-0010", title: "Reading order page", description: null, department: "Growth", sprint_planned: 2, route: "/reading-order", state: "shipped", state_sprint: 2 },
  { id: "R-0002", title: "Guide page for the press", description: null, department: "Essence", sprint_planned: 1, route: "/guide", state: "shipped", state_sprint: 2 },
  { id: "R-0001", title: "Press section on home", description: null, department: "Essence", sprint_planned: 1, route: "/", state: "shipped", state_sprint: 2 },
  { id: "R-0024", title: "Search", description: null, department: "Brand", sprint_planned: 3, route: "/search", state: "planned", state_sprint: 3 },
];
vi.mock("@/lib/spine", () => ({ getRoadmapItems: async () => ITEMS }));
vi.mock("../design/motion", () => {
  function Pass({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }
  return {
    MotionRoot: Pass,
    useMotion: () => ({}),
    Scene: Pass,
    Pin: Pass,
    Layer: Pass,
    Reveal: Pass,
    SplitText: Pass,
    ScrollColor: Pass,
  };
});

import Features from "../app/features/page";

const count = (html: string, needle: string) => html.split(needle).length - 1;
const shipped = ITEMS.filter((it) => it.state === "shipped");

describe("the features page", () => {
  it("lists every shipped feature once, in the order it was planned", async () => {
    const html = renderToStaticMarkup(await Features());
    expect(count(html, 'data-element="features.feature.')).toBe(shipped.length);
    const order = ["R-0001", "R-0002", "R-0010"].map((id) => html.indexOf(`data-element="features.feature.${id}"`));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    for (const f of shipped) expect(html).toContain(f.title);
  });

  it("counts the features the roadmap has shipped", async () => {
    const html = renderToStaticMarkup(await Features());
    expect(html).toMatch(/>3<\/p>[\s\S]*Features shipped/);
  });

  it("names each feature's page in plain words and links to it", async () => {
    const html = renderToStaticMarkup(await Features());
    expect(html).toContain(">Reading order</p>");
    expect(html).toContain(">Home</p>");
    for (const f of shipped) expect(html).toContain(`href="${f.route}"`);
  });

  it("lists the features still being built beneath, without codes or sizes", async () => {
    const html = renderToStaticMarkup(await Features());
    expect(count(html, 'data-element="features.ticket.')).toBe(1);
    expect(html.indexOf('data-element="features.tickets"')).toBeGreaterThan(html.indexOf('data-element="features.list"'));
    expect(html).toContain("Planned for Sprint 3.");
    expect(html).not.toMatch(/>(R-\d{4}|P[012]|[SML])</);
  });
});
