// Who the company builds for.
//
// The product is built for one customer at a time: a segment, and one person
// who stands for it, with their work and the problem the product solves for
// them. The founding customer is solo founders (org/company/customer.md).
//
// At the start of each era, when the departments choose the role model
// (org/lib/identity.mjs), the department holding the pen sets the era's
// customer by its mandate:
//   Growth widens it, to a segment the company has not served before;
//   Brand reframes it, the same people described anew for the era;
//   Essence returns it to the founding customer, solo founders.
//
// Every era's customer is a dated profile in the customers table. None is
// retired: the plans read the current customer and every one before it.

import { eraOfSprint } from "./era-rules.mjs";
import { penFor } from "./departments.mjs";
import { words } from "./restatement.mjs";

export const FOUNDING_CUSTOMER = {
  segment: "Solo founders",
  name: "Nadia",
  role: "Nadia left eight years of running operations for regional clinics to found a company on her own, building scheduling software that three clinics already use every day.",
  problem: "Every week she spends building is a week she is not selling, and she can neither afford a team nor wait months to hire one.",
  reason: "Solo founders have the clearest need for a product team they do not have to hire.",
};

// The people on the user panel (org/company/users.md). A customer's person is
// never one of them.
export const PANEL_NAMES = ["Ines", "Theo", "Marguerite"];

export const DIRECTIONS = { Growth: "widen", Brand: "reframe", Essence: "return" };

export const SEGMENT_WORDS = 8;
export const SENTENCE_WORDS = 40;

const firstSprintOf = (era) => (era - 1) * 4 + 1;

// How an era's customer is set: "founding" in the first era, then by the pen.
export function directionFor(era) {
  if (era <= 1) return "founding";
  return DIRECTIONS[penFor(firstSprintOf(era))];
}

export const setterFor = (era) => penFor(firstSprintOf(Math.max(1, era)));

// The customer a sprint plans for: its era's, else the latest before it, else
// the founding customer.
export function customerFor(sprintNumber, customers = []) {
  const era = eraOfSprint(sprintNumber);
  const earlier = customers.filter((c) => c.era <= era).sort((a, b) => a.era - b.era);
  return earlier.at(-1) ?? { era: 1, ...FOUNDING_CUSTOMER, direction: "founding", set_by: setterFor(1) };
}

const str = { type: "string" };
export const CUSTOMER_SCHEMA = {
  type: "object",
  properties: { segment: str, name: str, role: str, problem: str, reason: str },
  required: ["segment", "name", "role", "problem", "reason"],
  additionalProperties: false,
};

const RULES = {
  widen:
    "Growth holds the pen as the era begins, so Growth widens our customer: a segment we have not served before, larger than any we have served, where the product can reach further. A customer can be any person, team, organization or system that needs software built and kept up.",
  reframe:
    "Brand holds the pen as the era begins, so Brand reframes our customer: the same people we served last era, described anew in the language of this era and its role model, with a new name for the segment and a new person who stands for it.",
  return:
    "Essence holds the pen as the era begins, so Essence returns our customer to the one we were founded for: solo founders, people with an idea and no team to build it. Describe them as they are now, through a new person who stands for them.",
};

// The meeting's instructions for the era's customer.
export function customerSystem(direction) {
  if (!RULES[direction]) return "";
  return `# Who we build for this era

The product is built for one customer at a time. As the era begins, the department holding the pen sets the era's customer by its mandate, and the meeting writes the profile. ${RULES[direction]}

Write "customer":
- "segment": who they are, as a plural noun phrase of at most ${SEGMENT_WORDS} words, such as "Solo founders".
- "name": the first name of one person who stands for the segment. Every profile has its own person: never anyone named in our earlier profiles, on our user panel or in our org.
- "role": their work, in one sentence that names them.
- "problem": the problem the product solves for them, in one sentence.
- "reason": why they are our customer this era, in one sentence.

Each sentence has at most ${SENTENCE_WORDS} words.`;
}

const line = (c) => `- Era ${c.era}${c.sprint_number ? ` (Sprint ${c.sprint_number})` : ""}: ${c.segment}. ${c.name}: ${c.role} ${c.problem}`;

// What the meeting reads: every profile so far, the current one last.
export function customerHistory(customers = []) {
  const all = customers.length ? customers : [{ era: 1, ...FOUNDING_CUSTOMER }];
  return `Our customers so far, the current one last:\n${all.map(line).join("\n")}`;
}

const same = (a = "", b = "") => a.trim().toLowerCase() === b.trim().toLowerCase();

// Code's checks on the era's customer. taken: names no profile may use.
export function customerProblems(customer, { direction, customers = [], taken = [] }) {
  const p = [];
  if (!customer) return ["The era's customer is missing."];
  const { segment = "", name = "", role = "", problem = "", reason = "" } = customer;
  if (!segment.trim()) p.push("The customer needs a segment.");
  if (words(segment).length > SEGMENT_WORDS) p.push(`The segment is longer than ${SEGMENT_WORDS} words.`);
  if (!/^[A-Z][a-zA-Z'-]+$/.test(name.trim())) p.push("The customer's person is one first name, capitalized.");
  const earlierNames = [...customers.map((c) => c.name), FOUNDING_CUSTOMER.name, ...PANEL_NAMES, ...taken];
  if (earlierNames.some((n) => same(n, name))) p.push(`${name} is already named in our profiles, our panel or our org; the era's customer has a new person.`);
  for (const [field, text] of Object.entries({ role, problem, reason })) {
    if (!text.trim()) p.push(`The customer needs a ${field}.`);
    if (words(text).length > SENTENCE_WORDS) p.push(`The customer's ${field} is longer than ${SENTENCE_WORDS} words.`);
  }
  const segments = [FOUNDING_CUSTOMER.segment, ...customers.map((c) => c.segment)];
  const current = customers.at(-1)?.segment ?? FOUNDING_CUSTOMER.segment;
  if (direction === "widen" && segments.some((s) => same(s, segment))) p.push(`Growth widens to a segment we have not served before; "${segment}" has been our customer.`);
  if (direction === "reframe" && same(current, segment)) p.push(`Brand describes the segment anew; "${segment}" is how it was described last era.`);
  if (direction === "return" && !/founder/i.test(segment)) p.push("Essence returns the customer to solo founders; the segment names founders.");
  return p;
}

// The era's profile, ready to plan with and to save.
export function customerRecord(customer, { era, sprintNumber, direction }) {
  const sentence = (t) => (/[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);
  const base = direction === "founding" ? FOUNDING_CUSTOMER : customer;
  return {
    era,
    sprint_number: sprintNumber,
    set_by: setterFor(era),
    direction,
    segment: base.segment.trim().replace(/[.]$/, ""),
    name: base.name.trim(),
    role: sentence(base.role),
    problem: sentence(base.problem),
    reason: sentence(base.reason),
  };
}

// The customer, as the plans and reviews read it.
export function customerBlock(customer, customers = []) {
  if (!customer) return "";
  const earlier = customers.filter((c) => c.era < customer.era);
  return `# Who we build for

Our customer this era: ${customer.segment}. ${customer.name} stands for them. ${customer.role} ${customer.problem}${
    earlier.length
      ? `\nWe still build for everyone we have built for before: ${earlier.map((c) => `${c.segment} (${c.name}, era ${c.era})`).join("; ")}.`
      : ""
  }`;
}
