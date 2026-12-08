import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The first visit page: three sentences that say what the product is and that
// no login or account is needed, and the clarity vote under them.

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

import FirstVisit from "../app/first-visit/page";

describe("the first visit page", () => {
  it("explains that the product is a public web application that shows its usage and construction", async () => {
    const html = renderToStaticMarkup(await FirstVisit());
    expect(html).toContain(
      "The product is a public web application that shows its own usage and its own construction.",
    );
  });

  it("states that no login or account is needed, in three sentences", async () => {
    const html = renderToStaticMarkup(await FirstVisit());
    expect(html).toContain("No login or account is needed");
    const body = html.slice(html.indexOf('data-element="first-visit.body"'), html.indexOf('data-element="first-visit.vote"'));
    expect(body.match(/<p[ >]/g)?.length).toBe(3);
  });
});
