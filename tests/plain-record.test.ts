import { describe, it, expect } from "vitest";
import { plainCheck, plainNotes, plainText, plainTicket } from "../app/components/plain";

// The record in a reader's words on the public pages: no ticket or roadmap
// codes, no file paths, no measure functions, no escaped quotes, and nothing
// about how the work was checked or merged.

describe("the record in plain words", () => {
  it("names a measure written without parentheses", () => {
    expect(plainText("getEngagement: visits rise above 23.")).toBe("Engagement: visits rise above 23.");
  });

  it("shows quotes as a reader sees them and drops roadmap codes", () => {
    expect(plainText('There is a line that says \\"Built for what comes next.\\"')).toBe('There is a line that says "Built for what comes next."');
    expect(plainText("The carried ticket R-0015 Plain answers ships first.")).toBe("The carried ticket Plain answers ships first.");
  });

  it("keeps release notes to what shipped, without how it was merged", () => {
    const notes = "Sprint 1 shipped the core. One ticket, Plain answers, was carried forward. The sprint merged after four design checks, on the fallback, and the tests on record all pass.";
    expect(plainNotes(notes)).toBe("Sprint 1 shipped the core. One ticket, Plain answers, was carried forward.");
  });

  it("names a check by its page, not its file or ticket", () => {
    expect(plainCheck("the parts rule app/app/answers/page.tsx is built from the shared parts")).toBe("/app/answers is built from the shared parts");
    expect(plainCheck("the parts rule app/(spine)/press/page.tsx is built from the shared parts")).toBe("/press is built from the shared parts");
    expect(plainCheck("the homepage's who-it-is-for update (PM-2-2) shows the update text")).toBe("the homepage's who-it-is-for update shows the update text");
    expect(plainCheck("app/page.tsx sets no inline styles")).toBe("The homepage sets no inline styles");
  });

  it("describes an update ticket by whose it is, where it goes and its words", () => {
    const d = 'Place Growth\'s update over Who it is for (home.customer) on /. The update reads: "Built for founders building alone. The sentence now sits in large type with a strong accent, on the first screen, directly above Open the app." It is labeled "Update · Sprint 2 · Growth", and the original stays visible beneath it.';
    expect(plainTicket(d)).toBe('Growth\'s update to Who it is for on the homepage. It reads: "Built for founders building alone."');
  });
});
