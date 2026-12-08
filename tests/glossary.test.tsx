import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The glossary page: every term in plain words, each with a one-sentence
// definition and an anchor the plain key links to. The store is mocked.

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: 0, choices: { Yes: 0, No: 0 } }) }));
vi.mock("../design/motion", () => {
  function Pass({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
  }
  return {
    MotionRoot: Pass,
    useMotion: () => ({}),
    Scene: Pass,
    Pin: Pass,
    Layer: Pass,
    Reveal: Pass,
    SplitText: Pass,
    ScrollColor: Pass,
  };
});

import Glossary from "../app/glossary/page";
import { TERMS } from "../app/components/terms";

describe("the glossary page", () => {
  it("lists at least eight terms, each with a one-sentence definition", async () => {
    expect(TERMS.length).toBeGreaterThanOrEqual(8);
    const html = renderToStaticMarkup(await Glossary());
    for (const t of TERMS) {
      expect(html).toContain(`>${t.term}</dt>`);
      expect(html).toContain(`>${t.plain}</dd>`);
    }
  });

  it("gives each term an anchor the plain key can link to", async () => {
    const html = renderToStaticMarkup(await Glossary());
    for (const t of TERMS) expect(html).toContain(`id="${t.slug}"`);
  });
});
