import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/start (PM-1-20): exactly three steps, each linking to the page that does
// it; no sign-up and no per-visitor state; linked from the app's header.

import Start from "../app/app/start/page";
import { readFileSync } from "node:fs";

describe("/app/start", () => {
  it("shows exactly three steps, each linking to its page", async () => {
    const html = renderToStaticMarkup(<Start />);
    expect(html.match(/class="card"/g)?.length).toBe(3);
    expect(html).toContain('href="/app"');
    expect(html).toContain('href="/app/decisions"');
    expect(html).toContain('href="/app/feedback"');
  });

  it("needs no sign-up and keeps no per-visitor state", () => {
    const html = renderToStaticMarkup(<Start />);
    expect(html).not.toMatch(/<form|<input|cookie|localStorage/i);
  });

  it("is linked from the app's header", () => {
    expect(readFileSync("app/app/page.tsx", "utf8")).toContain('href="/app/start"');
  });
});
