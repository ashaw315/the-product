import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/answers (PM-1-16): at least six questions in plain words; the answers
// state the beta is free and has no accounts, matching the founding documents.

import Answers from "../app/app/answers/page";

describe("/app/answers", () => {
  const html = renderToStaticMarkup(<Answers />);

  it("answers at least six questions", () => {
    expect(html.match(/<section /g)?.length).toBeGreaterThanOrEqual(6);
  });

  it("says the beta is free and has no accounts", () => {
    expect(html).toContain("Nothing during the beta.");
    expect(html).toContain("The beta has no accounts");
  });

  it("keeps each answer to two sentences at most", () => {
    for (const a of html.matchAll(/<p class="lede">(.*?)<\/p>/g)) {
      expect(a[1].split(/[.!?](\s|$)/).filter((s) => s.trim()).length).toBeLessThanOrEqual(2);
    }
  });
});
