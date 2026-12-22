import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import declared from "@/app/collections.json";

// /app/clear (PM-2-8): a Yes or No on each page, counted in the clear collection
// by page and answer. The store is mocked with a running tally.

const tally = vi.fn();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));

import ClearPage from "../app/app/clear/page";
import { CLEAR_PAGES, pressClear } from "../app/components/ClearCheck";

describe("/app/clear", () => {
  beforeEach(() => {
    tally.mockResolvedValue({ total: 3, choices: { "/app/answers:Yes": 2, "/app/answers:No": 1 } });
  });

  it("lists each page with its Yes and No counts", async () => {
    const html = renderToStaticMarkup(await ClearPage());
    expect(html).toContain("Plain answers");
    expect(html).toContain("Yes 2 · No 1");
    expect(html).toContain("Yes 0 · No 0");
    expect(html.match(/>Yes</g)?.length).toBe(CLEAR_PAGES.length);
    expect(html.match(/>No</g)?.length).toBe(CLEAR_PAGES.length);
  });

  it("declares a clear choice for every page's Yes and No, within the store's limit", () => {
    const choices = (declared.collections as Record<string, { choices?: string[] }>).clear.choices!;
    expect(choices.length).toBeLessThanOrEqual(24);
    for (const p of CLEAR_PAGES) {
      expect(choices).toContain(`${p.href}:Yes`);
      expect(choices).toContain(`${p.href}:No`);
    }
  });

  it("presses Yes and No and the right counts change", async () => {
    const counts: Record<string, number> = {};
    const press = vi.fn(async (_name: string, body: { choice: string }) => {
      counts[body.choice] = (counts[body.choice] ?? 0) + 1;
      return { total: 0, choices: { ...counts } };
    });
    await pressClear(press, "/app/answers", "Yes");
    const after = await pressClear(press, "/app/answers", "No");
    expect(press).toHaveBeenCalledWith("clear", { choice: "/app/answers:Yes" });
    expect(after.choices).toEqual({ "/app/answers:Yes": 1, "/app/answers:No": 1 });
  });
});
