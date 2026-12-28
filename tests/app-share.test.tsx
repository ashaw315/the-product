import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/share (PM-3-6): a copy-link button for each recorded page, copies counted
// by page in the share collection. The store, the clipboard and the browser's
// send are mocked; the page renders with no network access.

const tallyMock = vi.fn<(name: string) => Promise<{ total: number; choices: Record<string, number> }>>();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tallyMock(name) }));

const counts: Record<string, number> = {};
const fakeSend = vi.fn(async (name: string, body?: { choice?: string }) => {
  if (name !== "share" || !body?.choice) throw new Error("bad press");
  counts[body.choice] = (counts[body.choice] ?? 0) + 1;
  return { total: Object.values(counts).reduce((a, b) => a + b, 0), choices: { ...counts } };
});

import Page from "../app/app/share/page";
import { copiesOf, copyPath } from "../app/components/ShareLinks";
import { RECORDED_PAGES } from "../app/components/app-pages";

describe("/app/share", () => {
  beforeEach(() => {
    for (const k of Object.keys(counts)) delete counts[k];
    tallyMock.mockResolvedValue({ total: 0, choices: {} });
    fakeSend.mockClear();
  });

  it("lists the app pages, each with a Copy link button", async () => {
    const html = renderToStaticMarkup(await Page());
    for (const p of RECORDED_PAGES) expect(html).toContain(`share.page-${p.slug}`);
    expect(html.match(/Copy link/g)?.length).toBe(RECORDED_PAGES.length);
  });

  it("copies the page's path and counts the copy by page", async () => {
    const writeText = vi.fn(async () => undefined);
    const page = RECORDED_PAGES.find((p) => p.slug === "feedback")!;
    const totals = await copyPath(page, { writeText }, fakeSend as never);
    expect(writeText).toHaveBeenCalledWith("/app/feedback");
    expect(fakeSend).toHaveBeenCalledWith("share", { choice: "feedback" });
    expect(copiesOf(totals, "feedback")).toBe(1);
    expect(copiesOf(totals, "start")).toBe(0);
  });

  it("shows how many times each page has been copied", async () => {
    tallyMock.mockResolvedValue({ total: 5, choices: { start: 3, glossary: 2 } });
    const html = renderToStaticMarkup(await Page());
    const start = html.slice(html.indexOf("share.page-start"), html.indexOf("share.page-glossary"));
    expect(start).toContain("3 copies");
  });

  it("renders with no network access", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await Page().then((el) => renderToStaticMarkup(el));
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
