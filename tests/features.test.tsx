import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The features page: every feature in the plan with its title, route and
// priority, and each route a link to that route.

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
import { PLAN } from "../app/components/plan";

const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("the features page", () => {
  it("lists every feature in the plan, once each", () => {
    const html = renderToStaticMarkup(<Features />);
    expect(count(html, 'data-element="features.feature.')).toBe(PLAN.length);
    for (const f of PLAN) {
      expect(count(html, `data-element="features.feature.${f.id}"`)).toBe(1);
      expect(html).toContain(f.title);
      expect(html).toContain(f.priority);
    }
  });

  it("lists the tickets in planned order, each with its estimate shown once", () => {
    const html = renderToStaticMarkup(<Features />);
    let last = -1;
    for (const t of PLAN) {
      const at = html.indexOf(`data-element="features.ticket.${t.id}"`);
      expect(at).toBeGreaterThan(last);
      last = at;
      const item = html.slice(at, html.indexOf("</li>", at));
      expect(item.split(`data-estimate="${t.estimate}"`).length - 1).toBe(1);
      expect(item).toContain(t.title);
    }
  });

  it("links each route to the route it names", () => {
    const html = renderToStaticMarkup(<Features />);
    for (const route of new Set(PLAN.map((f) => f.route))) {
      expect(html).toContain(`href="${route}"`);
    }
  });
});
