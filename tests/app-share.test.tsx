import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import declared from "@/app/collections.json";

// /app/share (PM-2-9): a Copy link button for each page, with each copy counted
// by page in the share collection. The store is mocked; the page must render
// with no network access at all.

const tally = vi.fn();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));

import SharePage from "../app/app/share/page";
import { SHARE_PAGES, pressShare } from "../app/components/ShareLinks";

describe("/app/share", () => {
  beforeEach(() => {
    tally.mockResolvedValue({ total: 2, choices: { "/app/answers": 2 } });
  });

  it("lists each page with a Copy link button and its copy count", async () => {
    const html = renderToStaticMarkup(await SharePage());
    expect(html.match(/>Copy link</g)?.length).toBe(SHARE_PAGES.length);
    expect(html).toContain("Plain answers");
    expect(html).toContain("2 copied");
    expect(html).toContain("0 copied");
  });

  it("declares a share choice for every page, within the store's limit", () => {
    const choices = (declared.collections as Record<string, { choices?: string[] }>).share.choices!;
    expect(choices.length).toBeLessThanOrEqual(24);
    for (const p of SHARE_PAGES) expect(choices).toContain(p.href);
  });

  it("copies the page's address and counts the copy by page", async () => {
    const copied: string[] = [];
    const press = vi.fn(async (_name: string, body: { choice: string }) => ({ total: 1, choices: { [body.choice]: 1 } }));
    const result = await pressShare(press, async (text) => void copied.push(text), "https://example.test", "/app/answers");
    expect(copied).toEqual(["https://example.test/app/answers"]);
    expect(press).toHaveBeenCalledWith("share", { choice: "/app/answers" });
    expect(result.choices).toEqual({ "/app/answers": 1 });
  });

  it("still counts the copy when the clipboard refuses", async () => {
    const press = vi.fn(async () => ({ total: 1, choices: {} }));
    await pressShare(press, async () => { throw new Error("denied"); }, "", "/app");
    expect(press).toHaveBeenCalledWith("share", { choice: "/app" });
  });

  it("renders with no network access", async () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network is not allowed in this test");
    });
    vi.stubGlobal("fetch", fetchSpy);
    try {
      const html = renderToStaticMarkup(await SharePage());
      expect(html).toContain("Copy a page");
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
