import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/first-five (PM-3-4): five numbered steps in order, each linking to an
// app page, and a Next step press counted in first-five by step number. The
// store and the browser's send are mocked.

const tallyMock = vi.fn<(name: string) => Promise<{ total: number; choices: Record<string, number> }>>();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tallyMock(name) }));

// A fake feature store behind the browser's send.
const counts: Record<string, number> = {};
const fakeSend = vi.fn(async (name: string, body?: { choice?: string }) => {
  if (name !== "first-five" || !body?.choice) throw new Error("bad press");
  counts[body.choice] = (counts[body.choice] ?? 0) + 1;
  return { total: Object.values(counts).reduce((a, b) => a + b, 0), choices: { ...counts } };
});
vi.mock("@/lib/store-client", () => ({ send: (name: string, body?: { choice?: string }) => fakeSend(name, body) }));

import Page from "../app/app/first-five/page";
import { pressStep, stepAfter, STEP_CHOICES } from "../app/components/FirstFive";

describe("/app/first-five", () => {
  beforeEach(() => {
    for (const k of Object.keys(counts)) delete counts[k];
    tallyMock.mockResolvedValue({ total: 0, choices: { "Step 1": 0, "Step 2": 0 } });
    fakeSend.mockClear();
  });

  it("shows five numbered steps in order, each linking to an app page", async () => {
    const html = renderToStaticMarkup(await Page());
    const positions = [1, 2, 3, 4, 5].map((n) => html.indexOf(`first-five.step-${n}`));
    positions.forEach((p) => expect(p).toBeGreaterThan(-1));
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(html).toContain('href="/app/start"');
    expect(html).toContain('href="/app/feedback"');
    expect(html.match(/Next step/g)?.length).toBe(5);
  });

  it("sets the first step in the heading style and the others in the lede style", async () => {
    const html = renderToStaticMarkup(await Page());
    const first = html.slice(html.indexOf("first-five.step-1"), html.indexOf("first-five.step-2"));
    const second = html.slice(html.indexOf("first-five.step-2"), html.indexOf("first-five.step-3"));
    expect(first).toContain('class="heading"');
    expect(second).not.toContain('class="heading"');
  });

  it("counts a press by step number and moves the path to the next step", async () => {
    const after = await pressStep(1);
    expect(fakeSend).toHaveBeenCalledWith("first-five", { choice: "Step 1" });
    expect(after.choices?.["Step 1"]).toBe(1);
    expect(stepAfter(1)).toBe(2);
    expect(stepAfter(5)).toBe(5);
    expect(STEP_CHOICES).toHaveLength(5);
  });
});
