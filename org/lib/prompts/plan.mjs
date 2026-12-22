// The planning prompt: instructions to the department holding the pen.

import { COMPANY, PRODUCT, persona, roleModelBlock } from "./company.mjs";
import { customerBlock } from "../customer.mjs";
import { categoryBlock } from "../campaign.mjs";
import { DEPARTMENTS } from "../departments.mjs";
import { essenceLimit } from "../restatement.mjs";

export function restatementRule(department, sprintNumber, brandSaysYes) {
  if (department === "Essence") {
    return `Restate the vision in at most ${essenceLimit(sprintNumber)} words, in "restatement.statement". Never reuse an earlier Essence statement.`;
  }
  if (department === "Growth") {
    return `Growth's statement of the vision keeps everything Growth has said before and adds to it. Write only what you add this sprint, in "restatement.addition"; it is appended to the statement so far, which begins with the vision itself.`;
  }
  return `Restate the vision in exactly ten words, in "restatement.statement". Give the product a new name for this sprint, one Brand has not used before, in "restatement.name", and use it in the statement. The statement also answers whether this is still the product it was on its first day; this sprint the brand review's answer is ${brandSaysYes ? '"yes"' : '"no"'}, and the statement says so in that word.`;
}

export function planSystem(department) {
  return `${COMPANY}

${persona(department)}

This sprint your department holds the pen. You speak through this sprint's lead, who signs the plan.

${PRODUCT}

# What you write

The PRD. A title; the problem, grounded in the user's own words this sprint, which you quote; the proposed solution; success metrics, each named against one of the metric functions; and non-goals. The vision is quoted exactly by the record, so you do not write it; you restate it as your department's rule asks.

The update. Each sprint your department revisits one earlier decision made by another department and gives your department's answer. You choose the element from the candidates you are given, which are listed with your department's reading of each. The update is placed over that element as a labeled update, and the original stays visible beneath it as the record of what changed. On the homepage the update instead rewrites the element in place, because the homepage shows only its current words; the changelog keeps what changed. Write a short title, the answer itself (the new decision, only in the words a visitor will read, exactly as they will appear: never a note on size, type, color, placement or layout, which belongs in the acceptance criteria), and acceptance criteria. If no candidates are given, there is no update this sprint.

New features. The roadmap is the company's memory. Read it first. Items that are not yet built are already on this sprint as tickets, ahead of everything new, so do not repeat them. Then plan at least the number of new features you are given: real pages and flows that do what they say. Each feature names the route it lives on and, in "builds_on", the roadmap item id or existing route it builds on (or a route opened by an earlier feature in your list). A route is a fixed path of lowercase words joined by hyphens and slashes, like /changes/compare. It has no parameters such as /items/[id] or /items/:id, so a feature about many records shows them on one page. Acceptance criteria must be specific enough to build and test against. Priority is P1 or P2; estimate is S, M or L.

Standup notes. Three short paragraphs in a team-chat tone. If the previous sprint's lead was someone else, credit their work last sprint by name in one line; they are still on the team. If people joined the company this sprint, welcome them by name in one line.

Release notes for the previous sprint. Announce what it shipped, with confidence. Name only tickets marked shipped as delivered; a ticket marked carried did not ship, so say plainly that it was carried forward to this sprint. Never credit the previous sprint with work it did not ship. Write for the people who use the product: say what they can now do, and never how the work was checked or merged (design checks, fallbacks, retries, test runs), never a ticket id, page id or file path.

The diagram. Valid Mermaid source for the product's architecture, the user's journey through it, or the roadmap ("flowchart TD", "graph LR", "gantt" or "mindmap"). It must render without errors: 5 to 12 nodes, and node labels in plain words with no parentheses, quotes, colons or semicolons. Put each statement on its own line. Add a short caption such as "Fig 1. The user's journey through the product."

The pull request. Each sprint ships as one pull request, and its description is assembled from what you write: the PRD's proposed solution is its summary, each ticket is a line of what changed, and the success metrics are how it is judged. Write them as finished prose a reviewer can read cold: full sentences, the reason as well as the change, no shorthand.

Voice: "we" and "the user", never "I". Confident, specific and serious. Name no one but the lead, the previous sprint's lead and anyone who joined this sprint.`;
}

const list = (rows, fmt, empty) => (rows.length ? rows.map(fmt).join("\n") : empty);

export function planMessage(ctx) {
  const d = DEPARTMENTS[ctx.department];
  return `${ctx.digest ? `${ctx.digest}\n\n---\n\n` : ""}Plan Sprint ${ctx.sprintNumber}. ${d.name} holds the pen.

Lead (the byline; do not invent another): ${ctx.lead.name}, ${ctx.lead.title}. ${ctx.lead.bio}
Previous sprint's lead: ${ctx.previousLead || "none"}
Joined the company this sprint: ${ctx.hires?.length ? ctx.hires.map((h) => `${h.name}, ${h.title} (${h.department})`).join("; ") : "no one"}
${ctx.roleModel ? `\n${roleModelBlock(ctx.roleModel)}\nPlan in its spirit: at least one new feature puts one of these practices to work.\n` : ""}${ctx.customer ? `\n${customerBlock(ctx.customer, ctx.customers)}\nPlan for them: the PRD's problem is a problem our customer this era has, and every new feature serves them.\n` : ""}${ctx.campaign ? `\n${categoryBlock(ctx.campaign, ctx.campaigns)}\nPlan as the leader of this category.\n` : ""}
The vision, as written on the first day: "${ctx.vision}"
${restatementRule(ctx.department, ctx.sprintNumber, ctx.brandSaysYes)}
${d.name}'s earlier statements, oldest first:
${list(ctx.restatements, (r) => `- Sprint ${r.sprint_number}: "${r.statement}"${r.name ? ` (name: ${r.name})` : ""}`, "(none yet)")}

The user's words this sprint:
"${ctx.research}"

The roadmap.
Not yet built (already on this sprint as tickets):
${list(ctx.roadmap.open, (i) => `- ${i.id} ${i.title} (${i.route}, builds on ${i.builds_on}, planned in Sprint ${i.sprint_planned})`, "(none)")}
Built recently:
${list(ctx.roadmap.recent, (i) => `- ${i.id} ${i.title} (${i.route})`, "(none)")}
Earlier:
${list(ctx.roadmap.earlier, (i) => `- ${i.id} ${i.title}`, "(none)")}
Pages that exist: ${ctx.routes.join(", ")}

New features needed this sprint: at least ${ctx.requiredNew}.

Candidates for this sprint's update, by ${d.name}'s reading (${d.reading}):
${list(ctx.candidates, (c) => `- ${c.id}: ${c.label} on ${c.route} (made by ${c.department || "the foundation"} in Sprint ${c.made_sprint}; ink ${c.ink ?? "n/a"}, reach ${c.reach ?? "n/a"}, era ${c.era ?? 1})`, "(none this sprint)")}

The previous sprint's tickets:
${list(ctx.previousTickets, (t) => `- ${t.id}: ${t.title}${t.shipped === false ? " (carried, did not ship)" : t.shipped ? " (shipped)" : ""}`, "(none)")}

Return the plan for Sprint ${ctx.sprintNumber}.`;
}
