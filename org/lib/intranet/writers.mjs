// The intranet's writers: who writes what each sprint, what they are told and
// how their documents are checked.
//
// After a sprint is planned and saved:
//   panel     three people who use the product each say how it is going
//   research  the first reviewing department reads what they said
//   study     the second reviewing department studies how a real organization
//             handles this sprint's kind of work, with web search
//   memo      the department holding the pen writes the sprint memo
//   goals     at the sprint that chose an era's role model, the era's goals
//   retro     at an era's last sprint, the era's retrospective
// Then the records review reads every new document against the record.
//
// Every one of these is optional: a call that fails is left out and the
// sprint goes on (org/intranet.mjs). A document the review flags is kept,
// marked, and left out of what the planners read.

import { COMPANY, PRODUCT, persona, roleModelBlock } from "../prompts/company.mjs";
import { penFor, reviewersFor } from "../departments.mjs";
import { eraOfSprint } from "../era-rules.mjs";
import { KIND_NAMES } from "./digest.mjs";

export const STUDY_SEARCHES = 3;
export const MAX_DOC_WORDS = 700;
export const MAX_TITLE_WORDS = 14;
export const PANEL_MEMORY = 3;

// The panel, as the founding set describes it (org/company/users.md).
export const PANEL = [
  {
    name: "Ines",
    about:
      "You are a product manager at a mid-sized software company whose team is always behind. You open the product most mornings on your phone, on the train, to see what it shipped since yesterday, and you notice when something takes longer to find than it used to.",
  },
  {
    name: "Theo",
    about:
      "You are a product designer at a small startup. You come back to see how the product looks and moves, and you notice type, spacing and color before anything else.",
  },
  {
    name: "Marguerite",
    about:
      "You run operations at a small nonprofit that has never had a software team. You read every word on a page, slowly, and you want things explained plainly. When a label means nothing to you, you say so, politely.",
  },
];

const words = (text) => String(text ?? "").split(/\s+/).filter(Boolean).length;
const str = { type: "string" };
export const DOC_SCHEMA = {
  type: "object",
  properties: { title: str, body: str },
  required: ["title", "body"],
  additionalProperties: false,
};
export const CHECK_SCHEMA = {
  type: "object",
  properties: {
    reviews: {
      type: "array",
      items: {
        type: "object",
        properties: {
          doc: { type: "integer" },
          contradictions: {
            type: "array",
            items: { type: "object", properties: { claim: str, record: str }, required: ["claim", "record"], additionalProperties: false },
          },
        },
        required: ["doc", "contradictions"],
        additionalProperties: false,
      },
    },
  },
  required: ["reviews"],
  additionalProperties: false,
};

// The era a sprint closes, or null. Eras run four sprints; the thirteenth runs
// from Sprint 49 to Sprint 53.
export const eraEndingAt = (n) => ((n % 4 === 0 && n <= 48) || n === 53 ? eraOfSprint(n) : null);

// The documents a sprint gets, in the order they are written.
export function schedule(n, { roleModelChosen = false } = {}) {
  const pen = penFor(n);
  const [first, second] = reviewersFor(n);
  const jobs = PANEL.map((m) => ({ kind: "panel", author: m.name, member: m }));
  jobs.push({ kind: "research", department: first });
  jobs.push({ kind: "study", department: second });
  jobs.push({ kind: "memo", department: pen });
  if (roleModelChosen) jobs.push({ kind: "goals", department: pen });
  if (eraEndingAt(n)) jobs.push({ kind: "retro", department: pen });
  return jobs;
}

// Who signs a department's document: the department's latest lead, or its
// first hire, or the department itself.
export function authorFor(department, state) {
  const led = state.sprints.filter((s) => s.department === department && s.pm_name).at(-1);
  if (led) return led.pm_name;
  return (state.staff ?? []).find((p) => p.department === department)?.name ?? department;
}

// The panel.

export function panelSystem(member) {
  return `You are ${member.name}, an ordinary person who uses a website called "the product". You are not a critic or technical. ${member.about}

Each week the company that makes it asks you how it is going, and you answer honestly in a few plain sentences. You only know what you can see on the screen and what you told them before. Describe what you notice in plain words. If something is better, say so; if something confuses you, say that.

Speak in the first person: plain and a little informal. Two to five sentences. No headings, lists or formatting. You know nothing about how the site is made: never mention sprints, teams, metrics, roadmaps or anyone building it.`;
}

export function panelMessage(ctx) {
  const content = [];
  const before = (ctx.past ?? []).slice(-PANEL_MEMORY);
  content.push({
    type: "text",
    text: before.length
      ? `What you told them before, oldest first:\n${before.map((p) => `- "${p}"`).join("\n")}`
      : "This is the first time they have asked you.",
  });
  const [older, newer] = ctx.screens?.length === 2 ? ctx.screens : [null, ctx.screens?.[0]];
  if (older) content.push({ type: "text", text: "The product the last time you opened it:" }, image(older));
  if (newer) content.push({ type: "text", text: "The product today:" }, image(newer));
  if (!newer) content.push({ type: "text", text: "You open the product today. It is only just getting started." });
  content.push({ type: "text", text: "How is it going for you this week?" });
  return content;
}

const image = ({ media_type, data }) => ({ type: "image", source: { type: "base64", media_type, data } });

// The departments' documents.

const KIND_RULES = {
  research: `You write this week's research note. Read what the user and the panel said this week, against what they said before. Say what they noticed, where they agree and where they differ, what it means for the product, and the one thing the next plan should answer. 250 to 400 words.`,
  study: `You write this week's study. Choose one real product, company or institution that does well the kind of work this sprint takes on. Search the web to check what it actually does today. Say what it does, how it works, what we should take from it and what we should not, given the product's rules. Say only what your searches confirmed. The first line of your answer is the title, as "Title: ...". Then the study, 250 to 400 words, in plain prose.`,
  memo: `You write this sprint's memo, signed by the lead. Say what we decided and why: the problem, the work and the update we placed over another department's decision, with our reason. Say what we set aside, what the last sprint taught us (from the record), and what we expect the numbers to do. 300 to 500 words.`,
  goals: `You write the era's goals. The departments have just chosen the era's role model. Set three to five goals for the era, each with a target against a metric function or a number on the record, starting from its value on the record today, and say why each matters to the user. 200 to 350 words.`,
  retro: `You write the era's retrospective. Say what the era set out to do (its goals, if they are on the intranet), what each of its sprints did, from the record, what worked, what did not, and what the next era should carry forward. 300 to 500 words.`,
};

export function writerSystem(kind, department) {
  return `${COMPANY}

${persona(department)}

${PRODUCT}

# Writing for the intranet

We are a writing company: decisions are made in documents, and every document is kept on the intranet and read by everyone who plans after us. ${KIND_RULES[kind]}

Write plainly and exactly. Cite the sprint, the page or the number. Numbers, dates, names and events come only from the record and the documents you are given; never invent a figure, a person, a partner, a customer or an event. Name only people who are on the record. Disagree with another department in writing when you do, and say what would change your mind.

Voice: "we", confident, specific and serious.${kind === "study" ? "" : ` Return a title of at most ${MAX_TITLE_WORDS} words and the body, in plain paragraphs, with no headings.`}`;
}

export function writerMessage(kind, ctx) {
  const sprint = ctx.sprint;
  const parts = [`Sprint ${sprint.number}. ${ctx.department} writes the ${KIND_NAMES[kind]}.`];
  if (kind !== "study") parts.push(ctx.digest || "(The intranet could not be read this sprint.)");
  if (ctx.roleModel) parts.push(roleModelBlock(ctx.roleModel));
  parts.push(
    `# This sprint\n\n${sprint.department} holds the pen. Lead: ${sprint.pm_name}, ${sprint.pm_title}.\nPRD: "${sprint.title}"\nProblem: ${sprint.problem ?? "(none)"}\nProposed solution: ${sprint.solution ?? "(none)"}`,
  );
  if (ctx.tickets?.length) {
    parts.push(
      `Tickets:\n${ctx.tickets.map((t) => `- ${t.id} [${t.kind}]: ${t.title}.${kind === "study" ? ` ${t.description ?? ""}` : ""}`).join("\n")}`,
    );
  }
  if (kind === "research") {
    parts.push(`The user's words this week:\n"${sprint.user_research ?? "(none)"}"`);
    parts.push(
      `The panel this week:\n${(ctx.panel ?? []).length ? ctx.panel.map((p) => `- ${p.author}: "${p.body}"`).join("\n") : "(the panel did not answer this week)"}`,
    );
  }
  if (kind === "study") parts.push("Search, then write the study.");
  else parts.push(`Write the ${KIND_NAMES[kind]}.`);
  return parts.join("\n\n");
}

// The study comes back as text with its title on the first line.
export function studyDoc(text) {
  const lines = String(text ?? "").trim().split("\n");
  const m = /^\s*(?:#+\s*)?title:\s*(.+)$/i.exec(lines[0] ?? "");
  if (!m) return { title: "", body: lines.join("\n").trim() };
  return { title: m[1].trim().replace(/^["*]+|["*]+$/g, ""), body: lines.slice(1).join("\n").trim() };
}

// The records review.

export const RECORDS_REVIEW = `You are the records editor at the product, a company whose product is a public web application called "the product". Every document filed on the company's intranet is read against the record before anyone plans from it.

Read each new document against the record and the founding set you are given. List, for each document, every claim the record contradicts: a number, a date, a sprint, a name, a page, an event or a decision that differs from the record, a person who is not on the record, or a claim that the product has something the founding set says it never has (accounts, payments, outside services, personal data). For each, quote the claim and say what the record says.

Opinions, plans, recommendations, expectations and claims about outside organizations are not contradictions. Be strict about facts and generous about judgment. A document with nothing to flag gets an empty list. Review every document, by its number.`;

export function checkMessage(ctx) {
  return `${ctx.digest || "(The record could not be read.)"}

# New documents for review

${ctx.docs.map((d, i) => `## Document ${i}: ${d.title}\n(${KIND_NAMES[d.kind]} by ${d.author}, Sprint ${d.sprint_number})\n\n${d.body}`).join("\n\n")}

Review every document.`;
}

// Code's own checks, before and after the records review.

// A document's own problems: empty or too long. A document with any is not
// filed at all.
export function docProblems(doc) {
  const p = [];
  if (!doc.title?.trim()) p.push("It has no title.");
  if (words(doc.title) > MAX_TITLE_WORDS) p.push(`Its title is longer than ${MAX_TITLE_WORDS} words.`);
  if (!doc.body?.trim()) p.push("It has no body.");
  if (words(doc.body) > MAX_DOC_WORDS) p.push(`It is longer than ${MAX_DOC_WORDS} words.`);
  return p;
}

// Names on the record are written "F. Surname"; one that is not on it is a
// person the document made up.
export function unknownNames(text, people) {
  const known = new Set(people);
  const found = String(text ?? "").match(/\b[A-Z]\. [A-Z][a-zA-Z'-]+/g) ?? [];
  return [...new Set(found.filter((n) => !known.has(n)))];
}

// Something said to have been done in a sprint that has not happened yet.
// Plans and targets for later sprints are fine; only what is told as done is
// caught here.
export function futureSprints(text, sprintNumber) {
  const done = /\b(?:in|during|by) Sprint (\d+),? (?:we|it|the product|they) (?:shipped|built|launched|added|placed|released|chose|hired|made|reached|passed)\b/gi;
  const found = [...String(text ?? "").matchAll(done)].map((m) => Number(m[1]));
  return [...new Set(found.filter((s) => s > sprintNumber))];
}

// The review's verdicts on the documents: flagged when the review or code
// found a contradiction, checked when the review found none, unchecked when
// the review did not run or skipped the document.
export function applyReview(docs, review, people) {
  const byDoc = new Map((review?.reviews ?? []).map((r) => [r.doc, r.contradictions ?? []]));
  return docs.map((d, i) => {
    const text = `${d.title}\n${d.body}`;
    const names = unknownNames(text, people).map((n) => ({ claim: n, record: "No one by this name is on the record." }));
    const later = futureSprints(text, d.sprint_number).map((s) => ({ claim: `Sprint ${s}`, record: `Sprint ${s} has not happened yet.` }));
    const found = byDoc.get(i);
    const flags = [...(found ?? []), ...names, ...later];
    const status = flags.length ? "flagged" : found ? "checked" : "unchecked";
    return { ...d, status, flags };
  });
}
