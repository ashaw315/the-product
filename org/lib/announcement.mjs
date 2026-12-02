// The launch announcement.
//
// Sprint 1 opens with a press release from the Brand department, published on
// the product's own press page, and a launch post on the product's own
// Instagram and Threads accounts. Brand writes the release in its own call
// while the sprint is planned; code checks it, dates it and saves it with the
// plan, so it is scanned with the plan before anything reaches the database.

import { words } from "./restatement.mjs";

// The sprint the product launches with, and where its press page lives.
export const LAUNCH_SPRINT = 1;
export const PRESS_ROUTE = "/press";

export const LIMITS = {
  headlineWords: 12,
  subheadWords: 30,
  paragraphs: [3, 5],
  paragraphWords: 90,
  bodyWords: 400,
  quoteWords: 60,
  aboutWords: 70,
};

const URL_LIKE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|app|co|ai|dev)\b)/i;
const EMAIL = /\S+@\S+/;

const clean = (text) => String(text ?? "").replace(/\s+/g, " ").trim();
const unquote = (text) => clean(text).replace(/^["“”']+|["“”']+$/g, "").trim();
const count = (text) => words(text).length;

// answer: { headline, subhead, body: [paragraph], quote, about } as Brand
// returned it. Returns a list of problems; empty when it can be published.
export function checkAnnouncement(answer) {
  const problems = [];
  const headline = clean(answer?.headline);
  const subhead = clean(answer?.subhead);
  const body = (answer?.body ?? []).map(clean).filter(Boolean);
  const quote = unquote(answer?.quote);
  const about = clean(answer?.about);
  const fields = { headline, subhead, quote, about, ...Object.fromEntries(body.map((p, i) => [`paragraph ${i + 1}`, p])) };

  if (!headline) problems.push("The headline is empty.");
  else if (count(headline) > LIMITS.headlineWords) problems.push(`The headline has ${count(headline)} words; it may have at most ${LIMITS.headlineWords}.`);
  if (!subhead) problems.push("The subhead is empty.");
  else if (count(subhead) > LIMITS.subheadWords) problems.push(`The subhead has ${count(subhead)} words; it may have at most ${LIMITS.subheadWords}.`);

  const [min, max] = LIMITS.paragraphs;
  if (body.length < min || body.length > max) problems.push(`The release has ${body.length} paragraphs; it needs ${min} to ${max}.`);
  body.forEach((p, i) => {
    if (count(p) > LIMITS.paragraphWords) problems.push(`Paragraph ${i + 1} has ${count(p)} words; each may have at most ${LIMITS.paragraphWords}.`);
  });
  const total = body.reduce((sum, p) => sum + count(p), 0);
  if (total > LIMITS.bodyWords) problems.push(`The release has ${total} words; it may have at most ${LIMITS.bodyWords}.`);
  if (body.length && !/\bthe product\b/i.test(body[0])) problems.push('The first paragraph must name "the product".');

  if (!quote) problems.push("The quote is empty.");
  else if (count(quote) > LIMITS.quoteWords) problems.push(`The quote has ${count(quote)} words; it may have at most ${LIMITS.quoteWords}.`);
  if (!about) problems.push('"About the product" is empty.');
  else if (count(about) > LIMITS.aboutWords) problems.push(`"About the product" has ${count(about)} words; it may have at most ${LIMITS.aboutWords}.`);

  for (const [name, text] of Object.entries(fields)) {
    if (/\d/.test(text)) problems.push(`The ${name} contains a figure. The release cites no numbers; the product reports its own.`);
    if (URL_LIKE.test(text) || EMAIL.test(text)) problems.push(`The ${name} contains an address. The press page carries the product's only address.`);
  }
  return problems;
}

// The release as it is saved and published: Brand's words, the date the
// sprint opens and the lead who is quoted.
export function announcementFor(answer, { sprintNumber, date, lead }) {
  return {
    sprint_number: sprintNumber,
    department: "Brand",
    published_on: date,
    headline: clean(answer.headline).replace(/\.$/, ""),
    subhead: clean(answer.subhead),
    body: answer.body.map(clean).filter(Boolean),
    quote: unquote(answer.quote),
    quote_name: lead.name,
    quote_title: lead.title,
    about: clean(answer.about),
  };
}

// The launch post: the headline, the line and the press page. It carries no
// date, so it reads the same whenever posting is switched on.
export function launchPostFor(announcement, { site, line }) {
  const address = `${site.replace(/^https?:\/\//, "").replace(/\/$/, "")}${PRESS_ROUTE}`;
  const headline = /[.!?]$/.test(announcement.headline) ? announcement.headline : `${announcement.headline}.`;
  return [headline, line, address].join("\n\n");
}
