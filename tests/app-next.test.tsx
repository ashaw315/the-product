import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/next (PM-1-7): four fixed directions, each a press, with the count
// beside each once the store has them, in a capped choice collection.

const tally = vi.fn(async () => ({
  total: 5,
  choices: { "Listen to more users": 3, "Ship faster": 1, "Explain every decision": 1, "Reach more founders": 0 },
}));
vi.mock("@/lib/store", () => ({ tally: () => tally() }));
vi.mock("@/lib/store-client", () => ({ send: vi.fn() }));

import Next from "../app/app/next/page";
import declared from "../app/collections.json";

const OPTIONS = ["Listen to more users", "Ship faster", "Explain every decision", "Reach more founders"];

describe("/app/next", () => {
  it("shows four fixed directions, each with a press action", async () => {
    const html = renderToStaticMarkup(await Next());
    for (const option of OPTIONS) expect(html).toContain(`>${option}</button>`);
    expect(html.match(/<button/g)?.length).toBe(4);
    expect(html.match(/data-action="main"/g)?.length).toBe(1);
  });

  it("shows the count beside each direction", async () => {
    const html = renderToStaticMarkup(await Next());
    expect(html).toContain(">3<");
    expect(html).toContain("Listen to more users");
  });

  it("declares its collection with the same four directions and a cap", () => {
    const c = declared.collections["product-direction"] as { kind: string; choices: string[]; cap: number };
    expect(c.kind).toBe("choice");
    expect(c.choices).toEqual(OPTIONS);
    expect(c.cap).toBeLessThanOrEqual(20000);
  });
});
