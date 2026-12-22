// Plans one sprint.
//
// 0. At the first plan of each era, the departments choose the company's role
//    model for the era and hire for it (org/lib/identity.mjs), and Brand
//    names the era's category and writes its poster (org/lib/campaign.mjs).
// 1. The user looks at the product and says how it is going.
// 2. The department holding the pen reads the roadmap and the record, then
//    writes the PRD, picks the element it updates, plans new features and
//    restates the vision.
// 3. Code assembles the tickets: carried roadmap items first, then the
//    update, then the new features.
// 4. Each of the other two departments reviews the tickets, adds one
//    requirement to every ticket and restates the vision.
// 5. In the launch sprint, Brand writes the press release the product
//    launches with.
//
// Every answer is checked in code. An answer that breaks a rule is sent back
// once with the problems listed; if it still fails, the sprint is not planned
// and nothing is written, so the next run plans it again.

import { penFor, reviewersFor, DEPARTMENTS } from "./departments.mjs";
import { pickLead } from "./roster.mjs";
import { chooseRoleModel, roleModelFor } from "./identity.mjs";
import { customerFor } from "./customer.mjs";
import { CAMPAIGN_SCHEMA, campaignFor, campaignProblems, campaignRecord } from "./campaign.mjs";
import { eraOfSprint } from "./era-rules.mjs";
import { checkRestatement, brandAnswer } from "./restatement.mjs";
import { candidatesFor, confirmPick } from "./targets.mjs";
import { requiredNewFeatures, roadmapForPlan, knownRoutes, checkFeatures, formatId } from "./roadmap.mjs";
import { planSchema, reviewSchema, announceSchema } from "./schemas.mjs";
import { planSystem, planMessage } from "./prompts/plan.mjs";
import { reviewSystem, reviewMessage } from "./prompts/review.mjs";
import { USER_SYSTEM, userMessage } from "./prompts/user.mjs";
import { announceSystem, announceMessage } from "./prompts/announce.mjs";
import { campaignSystem, campaignMessage } from "./prompts/campaign.mjs";
import { LAUNCH_SPRINT, checkAnnouncement, announcementFor } from "./announcement.mjs";
import { calendar, sprintStart } from "../loop/calendar.mjs";
import { LINE } from "./line.mjs";
import { diagramSource } from "./diagram.mjs";
import { bareTitle } from "./titles.mjs";
import { digestText } from "./intranet/digest.mjs";

export const MAX_CANDIDATES = 12;

// Tries for each department's review of a sprint: the first answer and three
// corrections. Brand's restatement must be exactly ten words.
export const REVIEW_ATTEMPTS = 4;

// intranet: what readIntranet() read (org/lib/intranet/digest.mjs), or null
// when it could not be read; the plan then goes on without it.
export async function planSprint({ state, previousTickets = [], originals = [], screens = [], intranet = null, model, log = () => {}, env = process.env }) {
  const { last } = state;
  if (last.number > 0 && !last.built_at) {
    throw new Error(`Sprint ${last.number} has not been built yet. It is finished before the next sprint is planned.`);
  }
  const n = last.number + 1;
  const pen = penFor(n);
  const history = state.sprints.filter((s) => s.number > 0);
  const said = (department) => state.restatements.filter((r) => r.department === department);
  const brandSaysYes = brandAnswer(said("Brand"));
  const digest = digestText(intranet);

  // 0. Who the company wants to be this era, and who joins it.
  let identity = null;
  let roleModel = roleModelFor(n, state.roleModels);
  if (!roleModel) {
    identity = await chooseRoleModel({ sprintNumber: n, pen, state, routes: knownRoutes(state.items), digest, model, log });
    roleModel = identity;
  }
  const hires = identity?.hires ?? [];
  const customers = [...(state.customers ?? []), ...(identity?.customer ? [identity.customer] : [])];
  const customer = customerFor(n, customers);
  const staff = [...(state.staff ?? []), ...hires];
  const lead = pickLead(n, pen, history, { staff, places: roleModel.places });
  const previousLead = last.number > 0 ? last.pm_name : null;

  // 0b. The era's campaign: the category Brand names, and its poster.
  const era = eraOfSprint(n);
  let campaign = campaignFor(era, state.campaigns ?? []);
  let newCampaign = null;
  if (!campaign) {
    const earlier = (state.campaigns ?? []).filter((c) => c.era < era);
    const cctx = { era, sprintNumber: n, vision: state.vision, line: LINE, roleModel, customer, customers, campaigns: earlier };
    const answer = await withRetries(
      (feedback) =>
        model.call({
          task: "campaign",
          ctx: cctx,
          system: campaignSystem(),
          content: campaignMessage(cctx) + feedback,
          schema: CAMPAIGN_SCHEMA,
          maxTokens: 4000,
        }),
      (a) => campaignProblems(a, { campaigns: earlier }),
      `Brand's campaign for era ${era}`,
    );
    newCampaign = campaignRecord(answer, { era, sprintNumber: n });
    campaign = newCampaign;
    log(`Brand names era ${era}'s category: "${campaign.category}". Poster: "${campaign.headline}"`);
  }
  const campaigns = [...(state.campaigns ?? []).filter((c) => c.era !== era), campaign].sort((a, b) => a.era - b.era);

  // 1. The user.
  const research = await model.call({
    task: "research",
    ctx: { sprintNumber: n, screens: screens.length },
    system: USER_SYSTEM,
    content: userMessage(screens),
    maxTokens: 1000,
  });
  log(`The user: "${research}"`);

  // 2. The plan.
  const { candidates: eligible, firstScreenDue } = candidatesFor(n, pen, state.elements, state.updates);
  const candidates = eligible.slice(0, MAX_CANDIDATES);
  const requiredNew = requiredNewFeatures(state.items, n);
  const ctx = {
    sprintNumber: n,
    department: pen,
    lead,
    previousLead,
    hires,
    roleModel,
    customer,
    customers,
    campaign,
    campaigns,
    vision: state.vision,
    restatements: said(pen),
    brandSaysYes,
    research,
    roadmap: { ...roadmapForPlan(state.items, n), all: state.items },
    routes: knownRoutes(state.items),
    requiredNew,
    candidates,
    previousTickets,
    digest,
  };

  const plan = await withRetries(
    (feedback) =>
      model.call({
        task: "plan",
        ctx,
        system: planSystem(pen),
        content: planMessage(ctx) + feedback,
        schema: planSchema(pen, candidates.map((c) => c.id)),
      }),
    (answer) => {
      const problems = checkFeatures(answer.features ?? [], { required: requiredNew, items: state.items });
      const r = checkRestatement(pen, n, said(pen), answer.restatement ?? {}, state.vision);
      if (!r.ok) problems.push(r.problem);
      if (candidates.length && !answer.update) problems.push("The plan has no update.");
      return problems;
    },
    `The plan for Sprint ${n}`,
  );

  // 3. The tickets.
  const tickets = [];
  const nextId = () => `PM-${n}-${tickets.length + 1}`;
  const original = new Map(originals.map((o) => [o.roadmap_id, o]));
  const open = state.items.filter((i) => !i.built);

  for (const item of open) {
    const o = original.get(item.id);
    tickets.push({
      id: nextId(),
      kind: "feature",
      department: item.department,
      title: o?.title ?? item.title,
      description: `Carried forward from Sprint ${item.sprint_planned}. ${o?.description ?? item.description}`,
      acceptance_criteria: o?.acceptance_criteria ?? [`The feature works at ${item.route}.`],
      priority: "P0",
      estimate: o?.estimate ?? "M",
      element_id: item.id,
      roadmap_id: item.id,
    });
  }

  let update = null;
  if (candidates.length) {
    const { element, fallback } = confirmPick(plan.update.element_id, candidates);
    if (fallback) log(`The pick "${plan.update.element_id}" was not eligible; the oldest candidate, ${element.id}, is used.`);
    const answer = plan.update.answer.trim();
    const ticket = {
      id: nextId(),
      kind: "update",
      department: pen,
      title: plan.update.title,
      // The homepage shows only its current words: an update there is
      // rewritten in place, and the changelog keeps the earlier words.
      description:
        element.route === "/"
          ? `Rewrite ${element.label} (${element.id}) on / in place with ${pen}'s update. ` +
            `It now reads: "${answer}${/[.!?]$/.test(answer) ? "" : "."}" The homepage shows only its current words, ` +
            `so the earlier words leave the page; the changelog keeps them.`
          : `Place ${pen}'s update over ${element.label} (${element.id}) on ${element.route}. ` +
            `The update reads: "${answer}${/[.!?]$/.test(answer) ? "" : "."}" It is labeled "Update · Sprint ${n} · ${pen}", ` +
            `and the original stays visible beneath it.`,
      acceptance_criteria: plan.update.acceptance_criteria,
      priority: "P0",
      estimate: "S",
      element_id: element.id,
      roadmap_id: element.roadmap_id ?? null,
    };
    tickets.push(ticket);
    update = { element_id: element.id, ticket_id: ticket.id, roadmap_id: element.roadmap_id ?? null, fallback, firstScreenDue };
  } else {
    log("No element is eligible for an update this sprint.");
  }

  const newItems = plan.features.map((f, i) => ({
    id: formatId(state.items.length + i + 1),
    title: f.title,
    description: f.description,
    department: pen,
    sprint_planned: n,
    route: f.route,
    builds_on: f.builds_on,
  }));
  plan.features.forEach((f, i) => {
    tickets.push({
      id: nextId(),
      kind: "feature",
      department: pen,
      title: f.title,
      description: `${f.description} Lives at ${f.route}; builds on ${f.builds_on}.`,
      acceptance_criteria: f.acceptance_criteria,
      priority: f.priority,
      estimate: f.estimate,
      element_id: newItems[i].id,
      roadmap_id: newItems[i].id,
    });
  });

  // 4. The reviews.
  const restatements = [{ department: pen, ...checkRestatement(pen, n, said(pen), plan.restatement, state.vision).restatement }];
  const requirements = [];
  const forReview = tickets.map(({ id, kind, element_id, title, description }) => ({ id, kind, element_id, title, description }));

  for (const department of reviewersFor(n)) {
    const rctx = { sprintNumber: n, department, vision: state.vision, restatements: said(department), brandSaysYes, roleModel, customer, customers, campaign, campaigns, tickets: forReview, digest };
    const review = await withRetries(
      (feedback) =>
        model.call({
          task: "review",
          ctx: rctx,
          system: reviewSystem(department),
          content: reviewMessage(rctx) + feedback,
          schema: reviewSchema(department, tickets.map((t) => t.id), DEPARTMENTS[department].properties),
        }),
      (answer) => {
        const problems = [];
        const covered = new Set((answer.requirements ?? []).map((r) => r.ticket_id));
        const missing = tickets.filter((t) => !covered.has(t.id)).map((t) => t.id);
        if (missing.length) problems.push(`These tickets have no requirement: ${missing.join(", ")}.`);
        const r = checkRestatement(department, n, said(department), answer.restatement ?? {}, state.vision);
        if (!r.ok) problems.push(r.problem);
        return problems;
      },
      `${department}'s review of Sprint ${n}`,
      REVIEW_ATTEMPTS,
    );

    const seen = new Set();
    for (const r of review.requirements) {
      if (seen.has(r.ticket_id) || !DEPARTMENTS[department].properties.includes(r.property)) continue;
      seen.add(r.ticket_id);
      requirements.push({ ticket_id: r.ticket_id, department, property: r.property, note: r.note });
    }
    restatements.push({ department, ...checkRestatement(department, n, said(department), review.restatement, state.vision).restatement });
  }

  // 5. The launch.
  let announcement = null;
  if (n === LAUNCH_SPRINT) {
    const actx = {
      sprintNumber: n,
      vision: state.vision,
      line: LINE,
      lead,
      title: bareTitle(plan.prd.title),
      tickets: tickets.map(({ title }) => ({ title })),
    };
    const answer = await withRetries(
      (feedback) =>
        model.call({
          task: "announce",
          ctx: actx,
          system: announceSystem(),
          content: announceMessage(actx) + feedback,
          schema: announceSchema(),
          maxTokens: 4000,
        }),
      checkAnnouncement,
      `Brand's announcement for Sprint ${n}`,
    );
    const date = sprintStart(n, calendar(env)).toISOString().slice(0, 10);
    announcement = announcementFor(answer, { sprintNumber: n, date, lead });
    log(`Brand announces the launch: "${announcement.headline}"`);
  }

  return {
    sprintNumber: n,
    department: pen,
    lead,
    research,
    prd: {
      title: bareTitle(plan.prd.title),
      vision_statement: state.vision,
      problem_statement: plan.prd.problem_statement,
      proposed_solution: plan.prd.proposed_solution,
      success_metrics: plan.prd.success_metrics,
      non_goals: plan.prd.non_goals,
      diagram: diagramSource(plan.prd.diagram),
      diagram_caption: plan.prd.diagram_caption,
    },
    standup_notes: plan.standup_notes,
    release_notes_previous: last.number > 0 ? plan.release_notes_for_previous_sprint : null,
    tickets,
    requirements,
    restatements,
    newItems,
    carried: open.map((i) => i.id),
    update,
    announcement,
    identity,
    campaign: newCampaign,
  };
}

// Asks, checks the answer and asks again with the problems, up to attempts
// times in all. A department review gets more tries than the rest: its
// restatement has to meet an exact count, which a model can miss twice.
async function withRetries(ask, check, what, attempts = 2) {
  let problems = [];
  for (let attempt = 0; attempt < attempts; attempt++) {
    const feedback = problems.length
      ? `\n\nThe previous answer could not be accepted:\n${problems.map((p) => `- ${p}`).join("\n")}\nReturn a corrected answer.`
      : "";
    const answer = await ask(feedback);
    problems = check(answer);
    if (!problems.length) return answer;
  }
  throw new Error(`${what} could not be accepted: ${problems.join(" ")}`);
}
