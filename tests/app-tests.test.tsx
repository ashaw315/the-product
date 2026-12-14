import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/tests (PM-1-17): the value awaited from getTestsPassing, one sentence on
// the share that pass, and one plain line when no tests are on record.

const getTestsPassing = vi.fn();
vi.mock("@/lib/product-metrics", () => ({ getTestsPassing: () => getTestsPassing() }));

import Tests from "../app/app/tests/page";

describe("/app/tests", () => {
  beforeEach(() => {
    getTestsPassing.mockResolvedValue(100);
  });

  it("shows the passing share as one large number", async () => {
    const html = renderToStaticMarkup(await Tests());
    expect(html).toContain('data-element="tests.value"');
    expect(html).toContain(">100%<");
  });

  it("states the share that pass in one sentence", async () => {
    const html = renderToStaticMarkup(await Tests());
    expect(html).toContain("100% of the product&#x27;s tests pass on the latest build.");
  });

  it("says so when no tests are on record", async () => {
    getTestsPassing.mockResolvedValue(Number.NaN);
    const html = renderToStaticMarkup(await Tests());
    expect(html).toContain("No tests on record yet.");
  });
});
