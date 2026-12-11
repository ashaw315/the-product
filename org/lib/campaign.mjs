// The era's campaign.
//
// At the first plan of each era, Brand names the product's category, the
// market it says the product leads, in a few words, and renames it every era.
// The category leads the homepage's hero. In the same call Brand writes the
// era's out-of-home poster: one headline and one line, set by the site in the
// era's design beside the category, the product's address and a QR code that
// carries the campaign's tags. The poster is a concept shown in its setting on
// the site and kept in the book. The loop buys no media.
//
// Code checks Brand's answer, adds the address and the tags, and saves the
// campaign with the plan. Every era's campaign stays in the campaigns table:
// none is replaced or retired.

import { words } from "./restatement.mjs";

export const CATEGORY_WORDS = [2, 5];
export const HEADLINE_WORDS = 8;
export const LINE_WORDS = 20;
export const REASON_WORDS = 40;

// Where the poster is shown in its setting, by era, in turn.
export const PLACEMENTS = ["Platform", "Corridor", "Station entrance"];
export const placementFor = (era) => PLACEMENTS[(Math.max(1, era) - 1) % PLACEMENTS.length];

export const SITE = (process.env.SITE_URL || "https://the-product-red.vercel.app").replace(/\/$/, "");

// The address the poster's QR code opens: the homepage, with the era's tags.
export function posterUrl(era, site = SITE) {
  const tags = new URLSearchParams({
    utm_source: "poster",
    utm_medium: "ooh",
    utm_campaign: `era-${era}`,
    utm_content: placementFor(era).toLowerCase().replace(/\s+/g, "-"),
  });
  return `${site.replace(/\/$/, "")}/?${tags}`;
}

const str = { type: "string" };
export const CAMPAIGN_SCHEMA = {
  type: "object",
  properties: { category: str, category_reason: str, headline: str, line: str },
  required: ["category", "category_reason", "headline", "line"],
  additionalProperties: false,
};

// The era's campaign, if Brand has written it.
export const campaignFor = (era, campaigns = []) => campaigns.find((c) => c.era === era) ?? null;

// The category the product is in at a sprint: its era's, else the latest before it.
export function categoryFor(era, campaigns = []) {
  return campaigns.filter((c) => c.era <= era).sort((a, b) => a.era - b.era).at(-1)?.category ?? null;
}

const URL_LIKE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|app|co|ai|dev)\b)/i;
const EMAIL = /\S+@\S+/;
const clean = (text) => String(text ?? "").replace(/\s+/g, " ").trim();
const unquote = (text) => clean(text).replace(/^["“”']+|["“”']+$/g, "").trim();
const same = (a = "", b = "") => unquote(a).replace(/[.!?]+$/, "").toLowerCase() === unquote(b).replace(/[.!?]+$/, "").toLowerCase();

// Code's checks on Brand's answer. campaigns: every earlier era's campaign.
export function campaignProblems(answer, { campaigns = [] } = {}) {
  const p = [];
  if (!answer) return ["The campaign is missing."];
  const category = unquote(answer.category);
  const reason = clean(answer.category_reason);
  const headline = unquote(answer.headline);
  const line = unquote(answer.line);
  const [min, max] = CATEGORY_WORDS;
  const n = words(category).length;

  if (!category) p.push("The category is empty.");
  else if (n < min || n > max) p.push(`The category has ${n} words; it needs ${min} to ${max}.`);
  if (/[.!?:;]/.test(category)) p.push("The category is a name, with no sentence punctuation.");
  if (/\bthe product\b/i.test(category)) p.push("The category names the market, not the product.");
  const earlier = campaigns.find((c) => same(c.category, category));
  if (earlier) p.push(`"${category}" was the category in era ${earlier.era}; each era names a new one.`);

  if (!reason) p.push("The category needs a reason.");
  else if (words(reason).length > REASON_WORDS) p.push(`The category's reason is longer than ${REASON_WORDS} words.`);

  if (!headline) p.push("The poster's headline is empty.");
  else if (words(headline).length > HEADLINE_WORDS) p.push(`The poster's headline has ${words(headline).length} words; it may have at most ${HEADLINE_WORDS}.`);
  if (!line) p.push("The poster's line is empty.");
  else if (words(line).length > LINE_WORDS) p.push(`The poster's line has ${words(line).length} words; it may have at most ${LINE_WORDS}.`);
  if (campaigns.some((c) => same(c.headline, headline))) p.push("The poster's headline ran in an earlier era; each era's poster has its own.");

  for (const [name, text] of Object.entries({ category, "category's reason": reason, "poster's headline": headline, "poster's line": line })) {
    if (/\d/.test(text)) p.push(`The ${name} contains a figure. The campaign cites no numbers.`);
    if (URL_LIKE.test(text) || EMAIL.test(text)) p.push(`The ${name} contains an address. The poster carries the product's address and code for you.`);
  }
  return p;
}

// The campaign as it is saved and shown.
export function campaignRecord(answer, { era, sprintNumber, site = SITE }) {
  const sentence = (t) => (/[.!?]$/.test(t) ? t : `${t}.`);
  return {
    era,
    sprint_number: sprintNumber,
    department: "Brand",
    category: unquote(answer.category).replace(/[.]$/, "").toLowerCase(),
    category_reason: sentence(clean(answer.category_reason)),
    headline: unquote(answer.headline).replace(/[.]$/, ""),
    line: sentence(unquote(answer.line)),
    placement: placementFor(era),
    url: posterUrl(era, site),
  };
}

const history = (campaigns) =>
  campaigns.length
    ? `Our categories so far, the current one last:\n${campaigns.map((c) => `- Era ${c.era}: ${c.category}. Poster: "${c.headline}"`).join("\n")}`
    : "This is the company's first campaign. The product has had no category before.";

// What the plans and reviews read: the category the company has named.
export function categoryBlock(campaign, campaigns = []) {
  if (!campaign) return "";
  const earlier = campaigns.filter((c) => c.era < campaign.era).map((c) => c.category);
  return `# Our category

Brand names the product's category this era: ${campaign.category}. It leads our homepage. ${campaign.category_reason}${
    earlier.length ? `\nThe categories we have named before: ${earlier.join("; ")}.` : ""
  }`;
}

export { history as campaignHistory };
