import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// /app/approve (PM-3-16): the latest release's notes from the record, one Approve
// press counted in release-approval, the new count shown after a press, and the
// cap said plainly when it is reached. The record and the store are mocked.

const stored = { total: 2 };

vi.mock("@/lib/store", () => ({ tally: async () => ({ total: stored.total }) }));
vi.mock("@/lib/spine", () => ({
  getReleaseNotes: async () => [
    { number: 3, title: "Third", vision: "x", department: "Growth", shipped_at: null, release_notes: "Plain notes for the third release." },
    { number: 2, title: "Second", vision: "x", department: "Growth", shipped_at: null, release_notes: "Older notes." },
  ],
  getRoadmap: async () => [],
  getRuns: async () => [],
  getSpec: async () => null,
  getRoadmapItems: async () => [],
}));

const fakeSend = vi.fn(async (name: string) => {
  if (name !== "release-approval") throw new Error("wrong collection");
  stored.total += 1;
  return { total: stored.total };
});

import Page from "../app/app/approve/page";
import { APPROVAL_CAP, approve, approvalsSentence } from "../app/components/ApproveRelease";

describe("/app/approve", () => {
  it("shows the latest release notes from the record", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain("Plain notes for the third release.");
    expect(html).not.toContain("Older notes.");
  });

  it("offers one Approve button and the approval count", async () => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain(">Approve</button>");
    expect(html).toContain("2 approvals so far.");
  });

  it("records one approval, and the count rises by one", async () => {
    const before = stored.total;
    const after = await approve(fakeSend as never);
    expect(fakeSend).toHaveBeenCalledWith("release-approval", {});
    expect(after.total).toBe(before + 1);
    expect(approvalsSentence(after.total)).toBe("3 approvals so far.");
  });

  it("says so plainly when the cap is reached", () => {
    expect(APPROVAL_CAP).toBeGreaterThan(0);
    expect(approvalsSentence(APPROVAL_CAP, APPROVAL_CAP)).toBe(`This release has reached its limit of ${APPROVAL_CAP} approvals.`);
  });
});
