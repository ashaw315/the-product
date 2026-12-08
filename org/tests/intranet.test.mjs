import { test } from "node:test";
import assert from "node:assert/strict";

import { foundingSet, FOUNDING_PAGES } from "../lib/intranet/founding.mjs";
import { readRecord, recordPages } from "../lib/intranet/record.mjs";
import { digestText, readIntranet, DIGEST_WORDS } from "../lib/intranet/digest.mjs";
import {
  schedule,
  eraEndingAt,
  studyDoc,
  docProblems,
  unknownNames,
  futureSprints,
  applyReview,
  authorFor,
  panelMessage,
  writerMessage,
  writerSystem,
  PANEL,
  MAX_DOC_WORDS,
} from "../lib/intranet/writers.mjs";
import { rehearse } from "../lib/rehearsal.mjs";
import { planMessage } from "../lib/prompts/plan.mjs";
import { reviewMessage } from "../lib/prompts/review.mjs";
import { nominateMessage, identityMessage } from "../lib/identity.mjs";

const words = (t) => t.split(/\s+/).filter(Boolean).length;

test("the founding set reads every page, in order", () => {
  const set = foundingSet();
  assert.deepEqual(set.map((p) => p.name), FOUNDING_PAGES);
  for (const p of set) assert.ok(words(p.text) > 100, `${p.name} has words`);
});

test("a founding page that cannot be read is left out, not fatal", () => {
  const set = foundingSet((name) => {
    if (name === "users.md") throw new Error("missing");
    return `# ${name}`;
  });
  assert.equal(set.length, FOUNDING_PAGES.length - 1);
  assert.ok(!set.some((p) => p.name === "users.md"));
});

test("the founding set never talks about itself as anything but a company", () => {
  const text = foundingSet().map((p) => p.text).join("\n").toLowerCase();
  for (const w of ["parody", "satire", "absurd", "joke", "art project", "fictional"]) assert.ok(!text.includes(w), w);
});

test("a part of the record that fails to read is left out, and the rest still reads", async () => {
  const db = {
    async query(sql) {
      if (/from staff/.test(sql)) throw new Error("no staff table");
      if (/from sprints/.test(sql)) return [{ number: 1, department: "Essence", pm_name: "E. Virtanen", pm_title: "Lead", title: "One press", tickets: 3, shipped_at: new Date(), user_research: "It is simple." }];
      return [];
    },
  };
  const record = await readRecord(db);
  assert.equal(record.staff, null);
  const pages = recordPages(record);
  assert.ok(pages.some((p) => p.title === "Decisions, sprint by sprint"));
  assert.ok(pages.find((p) => p.title === "The org").text.includes("E. Virtanen"));
});

test("an empty record gives no pages, and the digest still says so plainly", () => {
  assert.deepEqual(recordPages({}), []);
  const text = digestText({ founding: [], pages: [], docs: [] });
  assert.match(text, /No documents have been filed yet/);
});

test("no intranet means no digest, so the plan reads as it did before", async () => {
  assert.equal(digestText(null), "");
  const broken = await readIntranet({ query: async () => { throw new Error("down"); } }, { log: () => {} });
  // The record's parts fail one by one and are left out; the founding set still reads.
  assert.ok(broken === null || broken.pages.length === 0);
});

const doc = (id, sprint_number, kind, author, body = "Plain words.") => ({ id, sprint_number, kind, author, title: `${kind} ${id}`, body });

test("the digest keeps to its limit, dropping the oldest full documents to titles first", () => {
  const long = Array(600).fill("word").join(" ");
  const docs = [doc(1, 3, "goals", "A. One", long), doc(2, 4, "retro", "A. One", long), doc(3, 5, "memo", "B. Two", long), doc(4, 5, "research", "C. Three", long)];
  const full = digestText({ founding: [], pages: [], docs });
  assert.ok(full.includes("### goals 1") && full.includes("### memo 3"));
  const tight = digestText({ founding: [], pages: [], docs }, { limit: 1500 });
  assert.ok(words(tight) <= 1500, `${words(tight)} words`);
  assert.ok(tight.includes("goals 1"), "the oldest is still listed by title");
  assert.ok(!tight.includes("### goals 1"), "the oldest is no longer in full");
  assert.ok(tight.includes("### research 4"), "the newest stays in full");
  assert.ok(DIGEST_WORDS >= 5000);
});

test("each sprint gets the panel, a research note, a study and the memo; goals and retros at an era's edges", () => {
  const kinds = (n, o) => schedule(n, o).map((j) => j.kind);
  assert.deepEqual(kinds(2), ["panel", "panel", "panel", "research", "study", "memo"]);
  assert.ok(kinds(5, { roleModelChosen: true }).includes("goals"));
  assert.ok(!kinds(5).includes("goals"));
  assert.ok(kinds(4).includes("retro") && kinds(48).includes("retro") && kinds(53).includes("retro"));
  assert.ok(!kinds(49).includes("retro") && !kinds(52).includes("retro"));
  assert.equal(eraEndingAt(8), 2);
  const [research, study, memo] = schedule(7).slice(3).map((j) => j.department);
  assert.notEqual(research, memo);
  assert.notEqual(study, memo);
  assert.notEqual(research, study);
});

test("a document is signed by its department's latest lead, or its first hire", () => {
  const state = {
    sprints: [{ number: 1, department: "Essence", pm_name: "E. Virtanen" }, { number: 4, department: "Essence", pm_name: "E. Lindqvist" }],
    staff: [{ name: "G. Okafor", department: "Growth" }],
  };
  assert.equal(authorFor("Essence", state), "E. Lindqvist");
  assert.equal(authorFor("Growth", state), "G. Okafor");
  assert.equal(authorFor("Brand", state), "Brand");
});

test("the study's title comes from its first line", () => {
  assert.deepEqual(studyDoc("Title: **How GOV.UK writes**\nIt writes plainly."), { title: "How GOV.UK writes", body: "It writes plainly." });
  assert.equal(studyDoc("No title here.").title, "");
  assert.ok(docProblems({ title: "", body: "x" }).length);
  assert.ok(docProblems({ title: "A title", body: Array(MAX_DOC_WORDS + 1).fill("w").join(" ") }).length);
  assert.deepEqual(docProblems({ title: "A title", body: "A body." }), []);
});

test("code flags made-up people and work told as done in a sprint that has not happened", () => {
  assert.deepEqual(unknownNames("E. Virtanen met J. Doe.", ["E. Virtanen"]), ["J. Doe"]);
  assert.deepEqual(futureSprints("In Sprint 9 we shipped the map. By Sprint 8 we aim to double it.", 5), [9]);
  assert.deepEqual(futureSprints("In Sprint 4 we shipped the map.", 5), []);
});

test("the records review flags, checks or leaves documents unchecked", () => {
  const docs = [
    { sprint_number: 5, kind: "memo", author: "E. Virtanen", title: "Memo", body: "We shipped it." },
    { sprint_number: 5, kind: "research", author: "E. Virtanen", title: "Note", body: "The panel liked it." },
    { sprint_number: 5, kind: "study", author: "E. Virtanen", title: "Study", body: "Q. Nobody runs it." },
  ];
  const review = { reviews: [{ doc: 0, contradictions: [{ claim: "We shipped it.", record: "Nothing shipped in Sprint 5." }] }, { doc: 1, contradictions: [] }] };
  const out = applyReview(docs, review, ["E. Virtanen"]);
  assert.deepEqual(out.map((d) => d.status), ["flagged", "checked", "flagged"]);
  assert.equal(out[2].flags[0].claim, "Q. Nobody");
  // Without a review, documents are filed unchecked and the planners still read them.
  assert.deepEqual(applyReview(docs.slice(0, 2), null, ["E. Virtanen"]).map((d) => d.status), ["unchecked", "unchecked"]);
});

test("the panel sees two pictures and its own last words; it is never told about the company", () => {
  const screens = [{ media_type: "image/png", data: "a" }, { media_type: "image/png", data: "b" }];
  const content = panelMessage({ past: ["one", "two", "three", "four"], screens });
  assert.equal(content.filter((c) => c.type === "image").length, 2);
  const text = content.filter((c) => c.type === "text").map((c) => c.text).join(" ");
  assert.ok(!text.includes('"one"') && text.includes('"four"'));
  assert.equal(PANEL.length, 3);
});

const sprint = { number: 5, department: "Growth", pm_name: "N. Santos", pm_title: "Head of Reach", title: "Metric trends", problem: "P.", solution: "S.", user_research: "It is busy." };
test("the writers read the intranet and the sprint, and the study searches without it", () => {
  const ctx = { sprint, tickets: [{ id: "PM-5-1", kind: "feature", title: "Trends", description: "D." }], department: "Essence", digest: "# The company's intranet", panel: [{ author: "Ines", body: "Fine." }] };
  assert.ok(writerMessage("memo", ctx).startsWith("Sprint 5. Essence writes the sprint memo."));
  assert.ok(writerMessage("memo", ctx).includes("# The company's intranet"));
  assert.ok(writerMessage("research", ctx).includes('Ines: "Fine."'));
  assert.ok(!writerMessage("study", ctx).includes("# The company's intranet"));
  for (const k of ["research", "study", "memo", "goals", "retro"]) assert.match(writerSystem(k, "Brand"), /never invent a figure/);
});

test("the rehearsal answers every intranet call, and its review finds nothing", () => {
  const ctx = { sprint, tickets: [], department: "Brand", panel: [], member: PANEL[0], roleModel: { era: 2, name: "Linear" } };
  for (const k of ["research", "memo", "goals", "retro"]) {
    const d = rehearse(`intranet-${k}`, ctx);
    assert.ok(d.title && d.body, k);
  }
  assert.match(rehearse("intranet-study", ctx).text, /^Title: /);
  assert.equal(typeof rehearse("intranet-panel", ctx), "string");
  assert.deepEqual(rehearse("intranet-check", { docs: [{}, {}] }).reviews.map((r) => r.contradictions.length), [0, 0]);
});

test("plans, reviews and the role model's choice read the intranet first; without it they read as before", () => {
  const digest = "# The company's intranet\n\nThe founding set.";
  const base = {
    sprintNumber: 5, department: "Growth", lead: { name: "N. Santos", title: "Lead", bio: "Bio." }, previousLead: null, hires: [], roleModel: null,
    vision: "Built for what comes next.", restatements: [], brandSaysYes: false, research: "Fine.", roadmap: { open: [], recent: [], earlier: [] },
    routes: ["/"], requiredNew: 8, candidates: [], previousTickets: [], tickets: [], era: 2, previous: null, taken: [], nominations: [], pen: "Growth",
  };
  for (const message of [planMessage, reviewMessage, nominateMessage, identityMessage]) {
    assert.ok(message({ ...base, digest }).startsWith(digest), message.name);
    assert.ok(!message(base).includes("intranet"), message.name);
  }
});
