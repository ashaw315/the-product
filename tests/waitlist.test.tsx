import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /waitlist: founders who want the product to build their own product join a
// waiting list with one press. Nothing is asked for; the list is a count of
// visitors, and the page says how many are waiting. The store is mocked.

const tally = vi.fn();
vi.mock("@/lib/store", () => ({ tally: (name: string) => tally(name) }));

import Waitlist from "../app/(spine)/waitlist/page";

describe("/waitlist", () => {
  beforeEach(() => {
    tally.mockReset();
  });

  it("offers one press to join, as the page's main action", async () => {
    tally.mockResolvedValue({ total: 0 });
    const html = renderToStaticMarkup(await Waitlist());
    expect(html).toContain("Your product is next.");
    expect(html).toMatch(/data-action="main"[^>]*>Join the waiting list</);
    expect(tally).toHaveBeenCalledWith("waitlist");
  });

  it("asks for nothing: no form and no field", async () => {
    tally.mockResolvedValue({ total: 0 });
    const html = renderToStaticMarkup(await Waitlist());
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<input");
  });

  it("says how many founders are waiting once anyone is", async () => {
    tally.mockResolvedValue({ total: 12 });
    expect(renderToStaticMarkup(await Waitlist())).toContain("12 founders are waiting.");
    tally.mockResolvedValue({ total: 0 });
    expect(renderToStaticMarkup(await Waitlist())).not.toContain("founders are waiting");
  });

  it("still renders when the store cannot be read", async () => {
    tally.mockRejectedValue(new Error("no database"));
    expect(renderToStaticMarkup(await Waitlist())).toContain("Join the waiting list");
  });
});
