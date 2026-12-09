// The review prompt: a department that does not hold the pen reads the
// sprint's tickets and adds its requirement to each one.

import { COMPANY, persona, roleModelBlock } from "./company.mjs";
import { customerBlock } from "../customer.mjs";
import { categoryBlock } from "../campaign.mjs";
import { DEPARTMENTS, PROPERTIES } from "../departments.mjs";
import { restatementRule } from "./plan.mjs";

export function reviewSystem(department) {
  const d = DEPARTMENTS[department];
  return `${COMPANY}

${persona(department)}

This sprint another department holds the pen, and ${d.name} reviews its tickets.

# What you write

One requirement for every ticket, on the same element the ticket acts on. Choose the property your department owns that serves the ticket best:
${d.properties.map((p) => `- ${p}: ${PROPERTIES[p]}`).join("\n")}
In "note", say in one or two sentences what the requirement asks of the element and why it serves the user. Be specific and constructive; your requirement ships alongside the ticket's own work.

Your department's restatement of the vision for this sprint, as its rule asks.`;
}

export function reviewMessage(ctx) {
  const d = DEPARTMENTS[ctx.department];
  return `${ctx.digest ? `${ctx.digest}\n\n---\n\n` : ""}Review the tickets for Sprint ${ctx.sprintNumber}.

The vision, as written on the first day: "${ctx.vision}"
${restatementRule(ctx.department, ctx.sprintNumber, ctx.brandSaysYes)}
${d.name}'s earlier statements, oldest first:
${ctx.restatements.length ? ctx.restatements.map((r) => `- Sprint ${r.sprint_number}: "${r.statement}"${r.name ? ` (name: ${r.name})` : ""}`).join("\n") : "(none yet)"}

${ctx.roleModel ? `${roleModelBlock(ctx.roleModel)}\nWhere it serves the ticket, let your requirement follow the era's practices.\n\n` : ""}${ctx.customer ? `${customerBlock(ctx.customer, ctx.customers)}\nWrite each requirement for them.\n\n` : ""}${ctx.campaign ? `${categoryBlock(ctx.campaign, ctx.campaigns)}\n\n` : ""}Tickets:
${ctx.tickets.map((t) => `- ${t.id} [${t.kind}, element ${t.element_id}]: ${t.title}. ${t.description}`).join("\n")}

Return one requirement for each ticket, and your restatement.`;
}
