import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnnouncement, announcementFor, launchPostFor, LAUNCH_SPRINT, PRESS_ROUTE } from "../lib/announcement.mjs";
import { launchPending, postsFor } from "../loop/post.mjs";
import { planSprint } from "../lib/planner.mjs";
import { rehearsalModel } from "../lib/model.mjs";
import { SPINE_ROUTES, isSpineRoute } from "../lib/roadmap.mjs";
import { announceSystem } from "../lib/prompts/announce.mjs";

const good = {
  headline: "The product launches today",
  subhead: "An autonomous product team, in open beta.",
  body: [
    "The company today launches the product, an autonomous product team.",
    "The beta is free to open, and the product is built every week.",
    "What comes next is already on the roadmap.",
  ],
  quote: "“We built it for what comes next.”",
  about: "The product is an autonomous product team, built every week by its own company.",
};

test("a release within the rules can be published", () => {
  assert.deepEqual(checkAnnouncement(good), []);
});

test("the release cites no figures and carries no address", () => {
  const problems = checkAnnouncement({
    ...good,
    subhead: "Now in its first week.",
    body: [...good.body.slice(0, 2), "Visit www.example.com or write to press@example.com. Over 1,000 visitors."],
  });
  assert.ok(problems.some((p) => /paragraph 3 contains a figure/.test(p)));
  assert.ok(problems.some((p) => /paragraph 3 contains an address/.test(p)));
  assert.ok(!problems.some((p) => /subhead/.test(p)));
});

test("the release has three to five paragraphs, the first naming the product", () => {
  assert.ok(checkAnnouncement({ ...good, body: good.body.slice(0, 2) }).some((p) => /2 paragraphs/.test(p)));
  assert.ok(checkAnnouncement({ ...good, body: ["It launches today.", ...good.body.slice(1)] }).some((p) => /name "the product"/.test(p)));
  const long = Array.from({ length: 95 }, () => "word").join(" ");
  assert.ok(checkAnnouncement({ ...good, headline: long }).some((p) => /headline has 95 words/.test(p)));
});

test("the saved release is dated, quotes the lead and loses the quotation marks", () => {
  const a = announcementFor(good, { sprintNumber: 1, date: "2026-12-21", lead: { name: "A. Sato", title: "Head of Clarity" } });
  assert.equal(a.department, "Brand");
  assert.equal(a.published_on, "2026-12-21");
  assert.equal(a.quote, "We built it for what comes next.");
  assert.equal(a.quote_name, "A. Sato");
  assert.equal(a.body.length, 3);
});

test("the launch post is the headline, the line and the press page", () => {
  const text = launchPostFor({ headline: "The product launches today" }, { site: "https://the-product-red.vercel.app", line: "Built for what comes next." });
  assert.equal(text, "The product launches today.\n\nBuilt for what comes next.\n\nthe-product-red.vercel.app/press");
  assert.match(launchPostFor({ headline: "Is it here? Yes!" }, { site: "https://x.test/", line: "L" }), /^Is it here\? Yes!\n/);
});

test("the launch waits on each network until it has gone out there", () => {
  assert.deepEqual(launchPending([]), ["instagram", "threads"]);
  const posts = [
    { sprint_number: 1, network: "instagram", ok: true },
    { sprint_number: 1, network: "threads", ok: false },
    { sprint_number: 2, network: "threads", ok: true },
  ];
  assert.deepEqual(launchPending(posts), ["threads"]);
});

test("a later run posts the waiting launch first, then its own note", () => {
  const launch = { text: "launch", image: "a.jpg" };
  const note = { text: "sprint 4", image: "b.jpg" };
  assert.deepEqual(
    postsFor({ sprint: 4, network: "threads", launch, pending: ["threads"], note }).map((p) => [p.sprint, p.text]),
    [[1, "launch"], [4, "sprint 4"]],
  );
  assert.deepEqual(postsFor({ sprint: 4, network: "instagram", launch, pending: ["threads"], note }).map((p) => p.sprint), [4]);
  assert.deepEqual(postsFor({ sprint: LAUNCH_SPRINT, network: "threads", launch, pending: ["threads"], note }).map((p) => p.sprint), [1]);
  assert.deepEqual(postsFor({ sprint: 4, network: "threads", launch: null, pending: ["threads"], note }).map((p) => p.sprint), [4]);
});

test("the press page belongs to the company and is never planned over", () => {
  assert.ok(SPINE_ROUTES.includes(PRESS_ROUTE));
  assert.ok(isSpineRoute("/press"));
});

test("Brand is told the release cites no figures and names no one but the lead", () => {
  const system = announceSystem();
  assert.match(system, /cites no figures/);
  assert.match(system, /Name no one but the lead/);
});

const sprint0 = { number: 0, department: null, pm_name: null, vision: "Built for what comes next.", built_at: null };
const foundation = [
  { id: "home.line", route: "/", label: "The line", department: null, made_sprint: 0, first_screen: true, locked: true, ink: 0.3, reach: 0.4, era: 1, update_count: 0, last_updated: null },
  { id: "home.metrics", route: "/", label: "Metric tiles", department: null, made_sprint: 0, first_screen: true, locked: false, ink: 0.5, reach: 0.3, era: 1, update_count: 0, last_updated: null },
];
const fresh = () => ({ sprints: [sprint0], last: sprint0, vision: sprint0.vision, restatements: [], items: [], elements: foundation, updates: [] });

test("Sprint 1 opens with Brand's release, dated the day the sprint starts", async () => {
  const plan = await planSprint({ state: fresh(), model: rehearsalModel(), env: {} });
  const a = plan.announcement;
  assert.equal(a.sprint_number, 1);
  assert.equal(a.department, "Brand");
  assert.equal(a.published_on, "2026-12-13");
  assert.equal(a.quote_name, plan.lead.name);
  assert.equal(a.quote_title, plan.lead.title);
  assert.deepEqual(checkAnnouncement(a), []);
});

test("the rehearsal calendar dates the release on its own epoch", async () => {
  const plan = await planSprint({ state: fresh(), model: rehearsalModel(), env: { LOOP_EPOCH: "2026-12-08T14:00:00Z", LOOP_PERIOD_HOURS: "4" } });
  assert.equal(plan.announcement.published_on, "2026-12-08");
});

test("Brand's release fails twice and the sprint is not planned", async () => {
  const base = rehearsalModel();
  const model = { ...base, call: (req) => (req.task === "announce" ? { ...good, body: ["Only 1 paragraph."] } : base.call(req)) };
  await assert.rejects(planSprint({ state: fresh(), model, env: {} }), /Brand's announcement for Sprint 1 could not be accepted/);
});

test("no other sprint carries a release", async () => {
  const s1 = { number: 1, department: "Essence", pm_name: "K. Sato", pm_bio: "Previously at a developer platform.", built_at: "2026-12-21" };
  const plan = await planSprint({ state: { ...fresh(), sprints: [sprint0, s1], last: s1 }, model: rehearsalModel(), env: {} });
  assert.equal(plan.sprintNumber, 2);
  assert.equal(plan.announcement, null);
});

test("a note that already went out on a network is not posted there again", () => {
  const note = { text: "Sprint 4", image: "4.jpg" };
  const launch = { text: "Launch", image: "1.jpg" };
  const posts = [
    { sprint_number: LAUNCH_SPRINT, network: "threads", ok: true },
    { sprint_number: 4, network: "instagram", ok: false },
  ];
  assert.deepEqual(postsFor({ sprint: LAUNCH_SPRINT, network: "threads", launch: null, pending: [], note: launch, posts }), []);
  assert.deepEqual(postsFor({ sprint: LAUNCH_SPRINT, network: "instagram", launch: null, pending: ["instagram"], note: launch, posts }).map((p) => p.sprint), [1]);
  assert.deepEqual(postsFor({ sprint: 4, network: "instagram", launch, pending: ["instagram"], note, posts }).map((p) => p.sprint), [1, 4]);
});
