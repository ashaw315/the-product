import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/first-five (PM-2-7): five numbered steps in order, each one sentence and
// one link to an existing page. Each Next step press is counted in first-five
// by its step number, and the counter rises by one on each press.

vi.mock("@/lib/store-client", () => ({ send: vi.fn() }));

import FirstFivePage from "../app/app/first-five/page";
import { pressStep } from "../app/components/FirstFive";

describe("/app/first-five", () => {
  it("shows five numbered steps in order, each with one link to a page", () => {
    const html = renderToStaticMarkup(<FirstFivePage />);
    const positions = [1, 2, 3, 4, 5].map((n) => html.indexOf(`data-element="first-five.step-${n}"`));
    positions.forEach((p) => expect(p).toBeGreaterThan(-1));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(html).toContain('href="/app/start"');
    expect(html).toContain('href="/app/feedback"');
    expect(html.match(/class="more"/g)?.length).toBe(5);
  });

  it("gives each step a Next step button, and the first is the main control", () => {
    const html = renderToStaticMarkup(<FirstFivePage />);
    expect(html.match(/>Next step</g)?.length).toBe(5);
    expect(html).toContain('data-action="main"');
  });

  it("sets the current step, the first, in larger type than the others", () => {
    const html = renderToStaticMarkup(<FirstFivePage />);
    expect(html).toContain('class="heading">Read the three steps');
    expect(html).toContain('class="lede">Read a decision');
  });

  it("counts a press by step number and the counter rises by one", async () => {
    let total = 0;
    const press = vi.fn(async (_name: string, _body: { choice: string }) => ({ total: ++total }));
    const next = await pressStep(press, 3, 5);
    expect(press).toHaveBeenCalledWith("first-five", { choice: "3" });
    expect(total).toBe(1);
    expect(next).toBe(4);
    expect(await pressStep(press, 5, 5)).toBe(5);
  });
});
