import { describe, it, expect } from "vitest";
import { updateWords } from "../app/components/updates";

// An update's words, as a visitor reads them: the quoted words only, without
// the ticket's instructions, its page ids or a note on layout.

describe("updateWords", () => {
  it("reads the words of an update placed over earlier work", () => {
    const d = 'Place Essence\'s update over Opening paragraph (home.lede) on /. The update reads: "An autonomous product team for founders building alone." It is labeled "Update · Sprint 1 · Essence", and the original stays visible beneath it.';
    expect(updateWords(d)).toBe("An autonomous product team for founders building alone.");
  });

  it("reads the words of a homepage rewrite", () => {
    const d = 'Rewrite Who it is for (home.customer) on / in place with Growth\'s update. It now reads: "Built for founders building alone." The homepage shows only its current words, so the earlier words leave the page; the changelog keeps them.';
    expect(updateWords(d)).toBe("Built for founders building alone.");
  });

  it("leaves out a sentence about how the words are set out", () => {
    const d = 'Place Growth\'s update over Who it is for (home.customer) on /. The update reads: "Built for founders building alone. The product is the team you do not have to hire. The sentence now sits in large type with a strong accent, on the first screen, directly above Open the app." It is labeled "Update · Sprint 2 · Growth", and the original stays visible beneath it.';
    const words = updateWords(d)!;
    expect(words).toBe("Built for founders building alone. The product is the team you do not have to hire.");
    expect(words).not.toContain("home.customer");
  });

  it("gives nothing for a ticket with no quoted words", () => {
    expect(updateWords("Tidy the footer.")).toBeNull();
    expect(updateWords(null)).toBeNull();
  });
});
