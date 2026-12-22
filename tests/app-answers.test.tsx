import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import Answers from "../app/app/answers/page";

// /app/answers (PM-2-1): the questions a first-time visitor asks, each answered
// in one plain sentence, with the free beta and no accounts said plainly.

describe("/app/answers", () => {
  it("answers at least six questions in plain words", () => {
    const html = renderToStaticMarkup(<Answers />);
    const answers = html.match(/data-element="answers\.(?!page|head|list)[a-z]+"/g) ?? [];
    expect(answers.length).toBeGreaterThanOrEqual(6);
  });

  it("states that the beta is free and has no accounts", () => {
    const html = renderToStaticMarkup(<Answers />);
    expect(html).toContain("free to open during the beta");
    expect(html).toContain("The beta has no accounts");
  });

  it("sets no inline styles", () => {
    expect(readFileSync("app/app/answers/page.tsx", "utf8")).not.toMatch(/style=/);
    expect(renderToStaticMarkup(<Answers />)).not.toMatch(/style=/);
  });
});
