// The campaign prompt: at the start of each era, Brand names the product's
// category and writes the era's out-of-home poster.

import { COMPANY, PRODUCT, persona, roleModelBlock } from "./company.mjs";
import { customerBlock } from "../customer.mjs";
import { CATEGORY_WORDS, HEADLINE_WORDS, LINE_WORDS, REASON_WORDS, campaignHistory } from "../campaign.mjs";

export function campaignSystem() {
  return `${COMPANY}

${persona("Brand")}

${PRODUCT}

# The era's campaign

Every era, Brand names the product's category: the market the company says the product leads, in the words the company wants its market to use. The category is set above the line at the top of the homepage, and it is renamed at the start of every era. Brand also writes the era's out-of-home poster, the campaign's one public image, made for a transit platform or corridor.

# What you write

- "category": the category, as a noun phrase of ${CATEGORY_WORDS[0]} to ${CATEGORY_WORDS[1]} words, written in lowercase, such as a technology company would name the market it leads. It names the market, not the product, and it is new: never a category the company has named before. It follows from this era's role model and customer.
- "category_reason": why this is the category this era, in one sentence of at most ${REASON_WORDS} words.
- "headline": the poster's headline, at most ${HEADLINE_WORDS} words. It is read from across a platform in a moment.
- "line": the poster's one supporting line, a sentence of at most ${LINE_WORDS} words.

The poster is set for you in the era's design: the category, your headline and line, the product's name, its address and a code that opens it. Write no address, email or phone number, and no figures: no numbers, counts, dates or percentages, written as digits.

Voice: the company's. Confident, plain and exact, as a serious technology company writes its campaigns. Every word is true of the product as it is described above. Name no one, and no other company or product.`;
}

export function campaignMessage(ctx) {
  return `Write the campaign for era ${ctx.era}, which begins with Sprint ${ctx.sprintNumber}.

The vision, as written on the first day: "${ctx.vision}"
The product's line, which stays on the homepage: "${ctx.line}"

${ctx.roleModel ? `${roleModelBlock(ctx.roleModel)}\n\n` : ""}${ctx.customer ? `${customerBlock(ctx.customer, ctx.customers)}\n\n` : ""}${campaignHistory(ctx.campaigns)}

Return the category, its reason, and the poster's headline and line.`;
}
