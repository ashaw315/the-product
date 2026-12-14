import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The site's foundation: the shared parts, and the core pages built from them.
// The database is mocked through lib/spine and the metrics, and the motion
// toolbox is replaced by plain wrappers, so nothing needs a browser.

const spine = {
  getOrg: vi.fn(),
  getCurrentSprint: vi.fn(),
  getRoadmap: vi.fn(),
  getRoadmapItems: vi.fn(),
  getReleaseNotes: vi.fn(),
  getTestNames: vi.fn(),
  getResearch: vi.fn(),
  getUpdates: vi.fn(),
};
vi.mock("@/lib/spine", () => ({
  getOrg: () => spine.getOrg(),
  getCurrentSprint: () => spine.getCurrentSprint(),
  getRoadmap: () => spine.getRoadmap(),
  getRoadmapItems: () => spine.getRoadmapItems(),
  getReleaseNotes: () => spine.getReleaseNotes(),
  getTestNames: () => spine.getTestNames(),
  getResearch: () => spine.getResearch(),
  getUpdates: () => spine.getUpdates(),
}));
vi.mock("@/lib/product-metrics", () => ({
  getSprintCount: async () => 2,
  getFeatureCount: async () => 23,
}));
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

import { Badge, Card, Empty, Figure, PageHeader, Row, Section } from "../design/parts";
import Org from "../app/(spine)/org/page";
import Status from "../app/(spine)/status/page";
import Roadmap from "../app/(spine)/roadmap/page";
import Changelog from "../app/(spine)/changelog/page";
import Research from "../app/(spine)/research/page";

const html = async (page: () => Promise<ReactNode>) => renderToStaticMarkup((await page()) as never);

const RELEASES = [
  {
    number: 2,
    title: "Plain words and larger reach",
    vision: "Every visitor understands the homepage in one look.",
    department: "Growth",
    shipped_at: new Date().toISOString(),
    release_notes: null,
  },
  {
    number: 1,
    title: "One press, plainly shown",
    vision: "One press.",
    department: "Essence",
    shipped_at: "2026-12-07T22:53:11.643Z",
    release_notes: "Sprint 1 delivered the press.",
  },
];

beforeEach(() => {
  spine.getOrg.mockResolvedValue([
    { name: "E. Muller", department: "Essence", title: "Director", bio: "Leads Essence.", joined_sprint: 1, leading: false },
    { name: "F. Ibrahim", department: "Growth", title: "Product Manager", bio: "Leads Growth.", joined_sprint: 2, leading: true },
  ]);
  spine.getCurrentSprint.mockResolvedValue(2);
  spine.getRoadmap.mockResolvedValue([{ number: 2, title: "Plain words", vision: "One look.", shipped: true }]);
  spine.getRoadmapItems.mockResolvedValue([
    { id: "R-0003", title: "Plain key", description: null, department: "Growth", sprint_planned: 2, route: "/", state: "shipped", state_sprint: 2 },
    { id: "R-0024", title: "Search", description: null, department: "Essence", sprint_planned: 3, route: null, state: "planned", state_sprint: 3 },
  ]);
  spine.getReleaseNotes.mockResolvedValue(RELEASES);
  spine.getTestNames.mockResolvedValue([{ sprint_number: 2, name: "the press counts" }]);
  spine.getResearch.mockResolvedValue([{ number: 1, user_research: "I pressed it twice." }]);
  spine.getUpdates.mockResolvedValue([
    {
      sprint_number: 1,
      element_id: "home.scaffold",
      department: "Essence",
      title: "Building stamp, quieter",
      description: 'Place Essence\'s update over Building stamp on /. The update reads: "Built, and still building." It is labeled "Update · Sprint 1 · Essence".',
    },
  ]);
});

describe("the parts", () => {
  it("pass a data-element id through to the element they render", () => {
    const out = renderToStaticMarkup(
      <>
        <PageHeader data-element="a.head" eyebrow="E" title="T" lede="L" />
        <Section data-element="a.section" title="S" />
        <Figure data-element="a.figure" value={3} label="Three" />
        <Card data-element="a.card" title="C" />
        <Row data-element="a.row" title="R" />
        <Empty data-element="a.empty" title="Nothing yet" />
      </>,
    );
    for (const id of ["a.head", "a.section", "a.figure", "a.card", "a.row", "a.empty"]) {
      expect(out).toContain(`data-element="${id}"`);
    }
  });

  it("set the page title once, as the page's only h1", () => {
    const out = renderToStaticMarkup(<PageHeader title="Title" />);
    expect(out.match(/<h1/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<PageHeader eyebrow="E" />)).not.toContain("<h1");
  });

  it("mark a badge's tone with a solid dot", () => {
    expect(renderToStaticMarkup(<Badge tone="done">Shipped</Badge>)).toContain('class="badge badge-done"');
  });
});

describe("the company page", () => {
  it("shows all three departments, with Hiring where no one has joined yet", async () => {
    const out = await html(Org);
    for (const d of ["Essence", "Growth", "Brand"]) expect(out).toContain(`>${d}</h2>`);
    expect(out).toContain("Hiring");
    expect(out).toContain("Leading Sprint 2");
    expect(out).toContain("Joined in Sprint 1");
  });

  it("still renders when no one is on record", async () => {
    spine.getOrg.mockResolvedValue([]);
    const out = await html(Org);
    expect(out.match(/Hiring/g)).toHaveLength(3);
  });
});

describe("the status page", () => {
  it("reports each system from a real reading, and lists no test names", async () => {
    const out = await html(Status);
    expect(out).toContain("All systems operational.");
    expect(out).toContain("1 checks passing");
    expect(out).not.toContain("the press counts");
  });

  it("asks for attention when the database can't be read", async () => {
    spine.getTestNames.mockRejectedValue(new Error("down"));
    spine.getReleaseNotes.mockRejectedValue(new Error("down"));
    const out = await html(Status);
    expect(out).toContain("Some systems need attention.");
  });
});

describe("the roadmap", () => {
  it("lists every item by the sprint it was planned in, with where it stands", async () => {
    const out = await html(Roadmap);
    expect(out).toContain("Planned in Sprint 3");
    expect(out).toContain("Planned in Sprint 2");
    expect(out).toContain("Plain key");
    expect(out).toContain("Shipped");
    expect(out.indexOf("Planned in Sprint 3")).toBeLessThan(out.indexOf("Planned in Sprint 2"));
  });

  it("links only the features that have a page, never a carried or planned one", async () => {
    spine.getRoadmapItems.mockResolvedValue([
      { id: "R-0014", title: "Built page", description: null, department: "Essence", sprint_planned: 1, route: "/app/core", state: "built", state_sprint: 1 },
      { id: "R-0015", title: "Carried page", description: null, department: "Essence", sprint_planned: 1, route: "/app/answers", state: "carried", state_sprint: 1 },
      { id: "R-0016", title: "Planned page", description: null, department: "Growth", sprint_planned: 2, route: "/app/later", state: "planned", state_sprint: 2 },
    ]);
    const out = await html(Roadmap);
    expect(out).toContain('href="/app/core"');
    expect(out).toContain("Carried page");
    expect(out).not.toContain('href="/app/answers"');
    expect(out).not.toContain('href="/app/later"');
  });
});

describe("the changelog", () => {
  it("leads with the latest release and says what it shipped until its notes are written", async () => {
    const out = await html(Changelog);
    expect(out).toContain("Plain words and larger reach");
    expect(out).toContain("One feature shipped on Home.");
    expect(out).toContain("Plain key");
    expect(out).toContain("Sprint 1 delivered the press.");
  });

  it("never shows a release's vision as its news", async () => {
    const out = await html(Changelog);
    expect(out).not.toContain("Every visitor understands the homepage in one look.");
    expect(out).not.toContain("One press.</");
  });

  it("keeps each update placed over earlier work, in the words it placed", async () => {
    const out = await html(Changelog);
    expect(out).toContain('data-element="changelog.updates"');
    expect(out).toContain("Building stamp, quieter");
    expect(out).toContain("Built, and still building.");
    expect(out).toContain("Update · Sprint 1 · Essence");
  });

  it("leaves the updates out when there are none", async () => {
    spine.getUpdates.mockResolvedValue([]);
    expect(await html(Changelog)).not.toContain('data-element="changelog.updates"');
  });
});

describe("the roadmap", () => {
  it("lists each initiative by what it shipped, with no item codes", async () => {
    spine.getRoadmap.mockResolvedValue([
      { number: 2, title: "Plain words and larger reach", vision: "Every visitor understands the homepage in one look.", shipped: true },
    ]);
    const out = await html(Roadmap);
    expect(out).toContain("One feature shipped on Home.");
    expect(out).not.toContain("Every visitor understands the homepage in one look.");
    expect(out).not.toMatch(/R-\d{4}/);
  });
});

describe("the research page", () => {
  it("keeps each session in order", async () => {
    expect(await html(Research)).toContain("I pressed it twice.");
  });
});

