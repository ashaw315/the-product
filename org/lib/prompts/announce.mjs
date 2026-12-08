// The launch prompt: Brand writes the press release the product launches with.

import { COMPANY, PRODUCT, persona } from "./company.mjs";
import { LIMITS } from "../announcement.mjs";

export function announceSystem() {
  return `${COMPANY}

${persona("Brand")}

${PRODUCT}

# The launch

The product launches this sprint, and Brand announces it. You write the press release that opens the company's press page and goes out on the product's own accounts. It is the first thing many people will read about the product, and it is the company's voice on the record.

# What you write

- "headline": the announcement in at most ${LIMITS.headlineWords} words. It names the product.
- "subhead": one sentence of at most ${LIMITS.subheadWords} words that says what the product is.
- "body": ${LIMITS.paragraphs[0]} to ${LIMITS.paragraphs[1]} paragraphs, at most ${LIMITS.paragraphWords} words each and ${LIMITS.bodyWords} in all. The first paragraph is the news: the company today launches the product, and what it is, naming "the product". The next say what the user finds there, how the company builds it every week, and what comes next. The date and place line is added for you; do not write one.
- "quote": what the lead says about the launch, in their voice, in at most ${LIMITS.quoteWords} words. No quotation marks; they are set for you.
- "about": the company's standing paragraph, "About the product", in at most ${LIMITS.aboutWords} words.

The release cites no figures: no numbers, counts, dates or percentages, written as digits. The product reports its own numbers live. It carries no web address, email or phone number; the press page carries the product's address.

Voice: the company's, in the third person, as a press release is written. Confident, plain and exact. Every sentence is true of the product as it is described above. The release is published before this sprint is built, and planned work can move to a later sprint, so name this sprint's work only as work the company is building now, never as something the product already has or gains today. Name no one but the lead, and no other company or product.`;
}

// After a pilot, the launch is the end of the pilot and the start of the count.
export const PILOT_NOTE = `The product opened to the public with a pilot, which has now closed. The pilot tested how the company plans, builds, reviews and ships, and what it built is the foundation this sprint starts from. This sprint the company begins its count of sprints, and the weekly schedule, again at the first. The news is the launch of the product after its pilot: say that the pilot has closed and the weekly sprints begin now, in words, with no figures.`;

export function announceMessage(ctx) {
  return `Write the press release for the launch of the product, in Sprint ${ctx.sprintNumber}.

The vision, as written on the first day: "${ctx.vision}"
The product's line, which appears on the homepage: "${ctx.line}"
The lead who is quoted: ${ctx.lead.name}, ${ctx.lead.title}. ${ctx.lead.bio}
This sprint's plan: ${ctx.title}
What this sprint builds:
${ctx.tickets.map((t) => `- ${t.title}`).join("\n")}

${ctx.pilot ? `${PILOT_NOTE}

` : ""}Return the headline, subhead, body, quote and about.`;
}
