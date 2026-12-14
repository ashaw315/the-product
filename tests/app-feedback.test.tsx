import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/feedback (PM-1-6): one press chooses Clear, Unclear or Too plain; the
// running totals show beneath; the collection is declared and capped; there is
// no free-text field and no identity is shown.

const tally = vi.fn(async () => ({ total: 3, choices: { Clear: 2, Unclear: 1, "Too plain": 0 } }));
vi.mock("@/lib/store", () => ({ tally: () => tally() }));
vi.mock("@/lib/store-client", () => ({ send: vi.fn() }));

import Feedback from "../app/app/feedback/page";
import declared from "../app/collections.json";

describe("/app/feedback", () => {
  it("offers the three choices as presses, the first being the main control", async () => {
    const html = renderToStaticMarkup(await Feedback());
    for (const label of ["Clear", "Unclear", "Too plain"]) expect(html).toContain(`>${label}</button>`);
    expect(html.match(/data-action="main"/g)?.length).toBe(1);
    expect(html).not.toMatch(/disabled/);
  });

  it("shows the running totals beneath the choices", async () => {
    const html = renderToStaticMarkup(await Feedback());
    expect(html).toContain(">2<");
    expect(html).toContain(">1<");
    expect(html).toContain("Unclear");
  });

  it("has no free text field and shows no identity", async () => {
    const html = renderToStaticMarkup(await Feedback());
    expect(html).not.toMatch(/<input|<textarea/);
    expect(html).not.toMatch(/email|name=|user/i);
  });

  it("declares a capped choice collection with the same choices", () => {
    const c = declared.collections["feedback-clarity"] as { kind: string; choices: string[]; cap: number };
    expect(c.kind).toBe("choice");
    expect(c.choices).toEqual(["Clear", "Unclear", "Too plain"]);
    expect(c.cap).toBeGreaterThan(0);
  });
});
