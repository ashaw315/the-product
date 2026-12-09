import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Campaign, Evidence, Run } from "@/lib/spine";

// The era's campaigns, the evidence each sprint publishes, and the partners
// page. The database is mocked through lib/spine.

const spine = { getCampaigns: vi.fn(), getRuns: vi.fn(), getEvidence: vi.fn() };
vi.mock("@/lib/spine", () => ({
  getCampaigns: () => spine.getCampaigns(),
  getRuns: () => spine.getRuns(),
  getEvidence: (n: number) => spine.getEvidence(n),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

import Campaigns from "../app/(spine)/campaigns/page";
import CampaignPage from "../app/(spine)/campaigns/[era]/page";
import EvidenceIndex from "../app/(spine)/evidence/page";
import SprintEvidence from "../app/(spine)/evidence/[sprint]/page";
import Partners from "../app/(spine)/partners/page";
import { posterAddress } from "../app/components/Poster";
import { PARTNERS } from "@/lib/partners";

const CAMPAIGN: Campaign = {
  era: 1,
  sprint_number: 1,
  category: "autonomous product teams",
  category_reason: "It names what the product does for founders building alone.",
  headline: "Ships every week",
  line: "An autonomous product team that researches, plans, builds and ships software, on its own.",
  placement: "Platform",
  url: "https://the-product-red.vercel.app/?utm_source=poster&utm_medium=ooh&utm_campaign=era-1&utm_content=platform",
  created_at: "2026-12-14T09:05:00Z",
};

const RUN: Run = {
  number: 1,
  title: "A first look at the product",
  department: "Essence",
  lead: "Mara Ellis",
  planned_at: "2026-12-14T09:00:00Z",
  built_at: "2026-12-14T11:00:00Z",
  shipped_at: "2026-12-14T13:00:00Z",
  researched: true,
  tasks: 4,
  release_notes: null,
};

const EVIDENCE: Evidence = {
  run: RUN,
  shipped: [{ id: "R-0001", title: "Sprint list", route: "/app" }],
  site: { routes: 18, depth: 2, elements: 40, features: 1, flows: 0 },
  captures: [
    { page: "/", image_url: "https://example.org/sprint-1-home.png" },
    { page: "/app", image_url: "captures/sprint-1-app.png" },
  ],
  checks: [
    { name: "the homepage holds the line", passing: true },
    { name: "the app opens on its project", passing: false },
  ],
  log: [{ action: "ship", outcome: "success", line: "Sprint 1 shipped.", run_url: "https://github.com/ashaw315/the-product/actions/runs/1", created_at: "2026-12-14T13:00:00Z" }],
};

const html = async (page: Promise<React.ReactElement>) => renderToStaticMarkup(await page);

beforeEach(() => {
  spine.getCampaigns.mockResolvedValue([CAMPAIGN]);
  spine.getRuns.mockResolvedValue([RUN]);
  spine.getEvidence.mockResolvedValue(EVIDENCE);
});

describe("the campaigns", () => {
  it("show each era's category and its poster in its setting, with a code", async () => {
    const out = await html(Campaigns());
    expect(out).toContain("A new category, every era.");
    expect(out).toContain("autonomous product teams");
    expect(out).toContain("Ships every week");
    expect(out).toContain("Platform · Era 1 campaign");
    expect(out).toContain('class="poster-code"');
    expect(out).toContain("the-product-red.vercel.app");
    expect(out).toContain('href="/campaigns/1"');
  });

  it("say when no campaign has been written yet", async () => {
    spine.getCampaigns.mockResolvedValue([]);
    expect(await html(Campaigns())).toContain("No campaign yet.");
  });

  it("give each era's campaign a page of its own, with where its code leads", async () => {
    const out = await html(CampaignPage({ params: Promise.resolve({ era: "1" }) }));
    expect(out).toContain("Campaign · Era 1");
    expect(out).toContain("utm_campaign=era-1");
    await expect(CampaignPage({ params: Promise.resolve({ era: "2" }) })).rejects.toThrow("NOT_FOUND");
  });

  it("print the site's address without its tags", () => {
    expect(posterAddress(CAMPAIGN.url)).toBe("the-product-red.vercel.app");
  });
});

describe("the evidence", () => {
  it("lists every sprint's evidence page", async () => {
    const out = await html(EvidenceIndex());
    expect(out).toContain("Proof of every sprint.");
    expect(out).toContain('href="/evidence/1"');
    expect(out).toContain("Shipped");
  });

  it("publishes what a sprint shipped, its screens, its checks and its run log", async () => {
    const out = await html(SprintEvidence({ params: Promise.resolve({ sprint: "1" }) }));
    expect(out).toContain("Evidence · Sprint 1");
    expect(out).toContain("Sprint list");
    expect(out).toContain("1 of 2");
    expect(out).toContain("https://example.org/sprint-1-home.png");
    expect(out).not.toContain("captures/sprint-1-app.png");
    expect(out).toContain("Failing");
    expect(out).toContain("Sprint 1 shipped.");
    expect(out).toContain('href="/specs/1"');
  });

  it("is not found for a sprint that does not exist", async () => {
    spine.getEvidence.mockResolvedValue(null);
    await expect(SprintEvidence({ params: Promise.resolve({ sprint: "9" }) })).rejects.toThrow("NOT_FOUND");
  });
});

describe("the partners page", () => {
  it("lists only the platforms the product runs on", () => {
    const out = renderToStaticMarkup(Partners());
    expect(PARTNERS.map((p) => p.name)).toEqual(["GitHub", "Vercel", "Neon", "Anthropic"]);
    expect(out).toContain("Works with GitHub, Vercel, Neon and Anthropic.");
    expect(out).toContain('data-element="partners.head"');
    expect(out).toContain('data-element="partners.list"');
  });
});
