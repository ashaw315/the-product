import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The press page: the company's releases from the record, newest first, and
// an empty page before the first. The record is mocked, so nothing needs a
// database.

const getAnnouncements = vi.fn<() => Promise<unknown[]>>();
vi.mock("@/lib/spine", () => ({ getAnnouncements: () => getAnnouncements() }));

vi.mock("../design/motion", () => {
  function Pass({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }
  return { MotionRoot: Pass, useMotion: () => ({}), Scene: Pass, Pin: Pass, Layer: Pass, Reveal: Pass, SplitText: Pass, ScrollColor: Pass };
});

import Press from "../app/(spine)/press/page";
import { LINE } from "../design/eras";

const release = {
  sprint_number: 1,
  department: "Brand",
  published_on: "2026-12-21",
  headline: "The product launches today",
  subhead: "A public web application that shows its own usage and its own construction.",
  body: ["The company today launches the product.", "Every visitor is the user.", "It ships every week."],
  quote: "Today the user can see the product as it is.",
  quote_name: "E. Muller",
  quote_title: "Senior Director of Product Quality, Clarity and Experience Design",
  about: "The product is a public web application built every week by its own company.",
};

const render = async () => renderToStaticMarkup(await Press());

describe("the press page", () => {
  beforeEach(() => getAnnouncements.mockReset());

  it("is empty before the first release", async () => {
    getAnnouncements.mockResolvedValue([]);
    expect(await render()).toContain("no releases yet.");
  });

  it("sets the release: dated, every paragraph, the lead's words, about and the line", async () => {
    getAnnouncements.mockResolvedValue([release]);
    const html = await render();
    expect(html).toContain("The product launches today</h1>");
    expect(html).toContain("December 21, 2026");
    for (const p of release.body) expect(html).toContain(p);
    expect(html).toContain(`<blockquote class="face">${release.quote}</blockquote>`);
    expect(html).toContain("E. Muller, Senior Director");
    expect(html).toContain(release.about);
    expect(html).toContain(LINE);
  });
});
