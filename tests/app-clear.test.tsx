import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/clear (PM-3-5): a yes or no on each recorded page, counted in the clear
// collection by page and answer. The store and the browser's send are mocked.

const tallyMock = vi.fn<(name: string) => Promise<{ total: number; choices: Record<string, number> }>>();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tallyMock(name) }));

const counts: Record<string, number> = {};
const fakeSend = vi.fn(async (name: string, body?: { choice?: string }) => {
  if (name !== "clear" || !body?.choice) throw new Error("bad press");
  counts[body.choice] = (counts[body.choice] ?? 0) + 1;
  return { total: Object.values(counts).reduce((a, b) => a + b, 0), choices: { ...counts } };
});
vi.mock("@/lib/store-client", () => ({ send: (name: string, body?: { choice?: string }) => fakeSend(name, body) }));

import Page from "../app/app/clear/page";
import { countsOf, pressAnswer } from "../app/components/ClearPages";
import { RECORDED_PAGES } from "../app/components/app-pages";

describe("/app/clear", () => {
  beforeEach(() => {
    for (const k of Object.keys(counts)) delete counts[k];
    tallyMock.mockResolvedValue({ total: 0, choices: {} });
    fakeSend.mockClear();
  });

  it("lists the recorded pages, each with a Yes and a No button", async () => {
    const html = renderToStaticMarkup(await Page());
    for (const p of RECORDED_PAGES) expect(html).toContain(`clear.page-${p.slug}`);
    expect(html.match(/>Yes</g)?.length).toBe(RECORDED_PAGES.length);
    expect(html.match(/>No</g)?.length).toBe(RECORDED_PAGES.length);
  });

  it("counts a Yes and a No press on the right page", async () => {
    const yes = await pressAnswer("start", "Yes", fakeSend as never);
    expect(fakeSend).toHaveBeenLastCalledWith("clear", { choice: "start:Yes" });
    expect(countsOf(yes, "start")).toEqual({ Yes: 1, No: 0 });
    const no = await pressAnswer("start", "No", fakeSend as never);
    expect(countsOf(no, "start")).toEqual({ Yes: 1, No: 1 });
    expect(countsOf(no, "glossary")).toEqual({ Yes: 0, No: 0 });
  });

  it("shows the Yes and No counts for each page", async () => {
    tallyMock.mockResolvedValue({ total: 3, choices: { "feedback:Yes": 2, "feedback:No": 1 } });
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Yes 2 · No 1");
  });
});
