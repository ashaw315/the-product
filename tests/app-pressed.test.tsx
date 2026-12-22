import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/pressed (PM-2-6): each feature's press count, largest first, with the
// visits beside it and one sentence on the difference. The feature store and
// the metrics are mocked.

const counts = vi.fn<(name: string) => { total: number }>();
vi.mock("@/lib/store", () => ({ tally: (name: string) => Promise.resolve(counts(name)) }));
const getEngagement = vi.fn<() => Promise<number>>();
vi.mock("@/lib/product-metrics", () => ({ getEngagement: () => getEngagement() }));

import Pressed from "../app/app/pressed/page";

describe("/app/pressed", () => {
  beforeEach(() => {
    counts.mockImplementation((name) => ({ total: name === "feedback-clarity" ? 9 : name === "press-count" ? 4 : 0 }));
    getEngagement.mockResolvedValue(120);
  });

  it("lists each feature with its press count, largest first", async () => {
    const html = renderToStaticMarkup(await Pressed());
    const clarity = html.indexOf("How clear the product is");
    const home = html.indexOf("Presses on the homepage");
    expect(clarity).toBeGreaterThan(-1);
    expect(clarity).toBeLessThan(home);
    expect(html).toContain('data-element="pressed.feedback-clarity"');
  });

  it("shows a feature with no presses as zero", async () => {
    const html = renderToStaticMarkup(await Pressed());
    const row = html.slice(html.indexOf('data-element="pressed.glossary-clear"'));
    expect(row.slice(0, 400)).toContain(">0<");
  });

  it("shows the visits beside the presses, with a sentence on the difference", async () => {
    const html = renderToStaticMarkup(await Pressed());
    expect(html).toContain("13 presses in all, against 120 visits.");
    expect(html).toContain("A press is one choice on a feature; a visit is one page a person opens.");
    expect(getEngagement).toHaveBeenCalled();
  });

  it("says so plainly when no one has pressed anything yet", async () => {
    counts.mockImplementation(() => ({ total: 0 }));
    const html = renderToStaticMarkup(await Pressed());
    expect(html).toContain("No one has pressed anything yet.");
  });
});
