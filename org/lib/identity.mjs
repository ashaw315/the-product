// Who the company wants to be.
//
// At the first plan of each era, each department searches the web and
// nominates one real product, company or institution for the company to learn
// from: its role model for the era. The three then meet and choose one. The
// choice gives the era its mission (one sentence in the product's own words),
// three practices to borrow, the places its new people come from, and the
// people each department hires. Every plan, review and era design that
// follows reads it, until the next era chooses again.
//
// Nobody leaves: the hires join the org and wait their turn to lead their
// department (org/lib/roster.mjs).
//
// The same meeting sets the era's customer (org/lib/customer.mjs): the first
// era's is the founding customer; from the second era on, the department
// holding the pen as the era begins moves it by its mandate.

import { COMPANY, persona } from "./prompts/company.mjs";
import { ORDER } from "./departments.mjs";
import { eraOfSprint } from "./era-rules.mjs";
import { hireNames } from "./roster.mjs";
import { words } from "./restatement.mjs";
import { CUSTOMER_SCHEMA, customerSystem, customerHistory, customerProblems, customerRecord, directionFor, setterFor } from "./customer.mjs";

export const SEARCHES = 3; // the most web searches each nomination may make
export const HIRES = 2; // each department's hires, each era
export const MISSION_WORDS = 30;
export const PRACTICES = 3;
export const PLACES = 6;

const str = { type: "string" };
const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const department = { type: "string", enum: ORDER };

const IDENTITY_PROPERTIES = {
  nominations: { type: "array", items: object({ department, name: str, case: str }) },
  choice: object({ name: str, nominated_by: department, reason: str }),
  mission: str,
  practices: { type: "array", items: str },
  places: { type: "array", items: str },
  hires: { type: "array", items: object({ department, title: str, bio: str }) },
};

export const IDENTITY_SCHEMA = object(IDENTITY_PROPERTIES);

// From the second era on, the meeting also writes the era's customer.
export const identitySchema = (era) => (era > 1 ? object({ ...IDENTITY_PROPERTIES, customer: CUSTOMER_SCHEMA }) : IDENTITY_SCHEMA);

// The role model for a sprint's era, or null if the era has not chosen yet.
export const roleModelFor = (sprintNumber, roleModels = []) =>
  roleModels.find((r) => r.era === eraOfSprint(sprintNumber)) ?? null;

// The names an era may not choose: every earlier role model, except that the
// last era may return to the first.
export function takenNames(era, roleModels = []) {
  return roleModels.filter((r) => r.era < era && !(era === 13 && r.era === 1)).map((r) => r.name);
}

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function nominateSystem(dept) {
  return `${COMPANY}

${persona(dept)}

# Choosing who to learn from

At the start of each era the three departments choose one real product, company or institution for the company to learn from through the era: its role model. Your department nominates one.

Search the web to find it and to check what it actually does today. Choose through your department's mandate. It can be anything real that does its work well: a tool, a public service, a museum, an archive, a library, a publisher, a maker of objects or a piece of infrastructure. It need not make software. It is never a person, a political party or campaign, or a religious body.

Write in plain prose, at most 150 words: its name, what it is, and the one thing about how it works that the product should take, with the reason it would serve the user. Say only what your searches confirmed.`;
}

// ctx.digest: the company's intranet (org/lib/intranet/digest.mjs), or "".
const intranetFirst = (ctx) => (ctx.digest ? `${ctx.digest}\n\n---\n\n` : "");

export function nominateMessage(ctx) {
  return `${intranetFirst(ctx)}Era ${ctx.era} begins with Sprint ${ctx.sprintNumber}. ${ctx.department} nominates the company's role model for the era.

The vision, as written on the first day: "${ctx.vision}"
${ctx.previous ? `The role model of the era before: ${ctx.previous.name}. The mission it gave us: "${ctx.previous.mission}"` : "This is the company's first role model."}
Already chosen in earlier eras, so not eligible: ${ctx.taken.length ? ctx.taken.join(", ") : "none"}.
Pages the product has: ${ctx.routes.join(", ")}

Search, then make your nomination.`;
}

export function identitySystem(direction = "founding") {
  const customer = customerSystem(direction);
  return `${COMPANY}

# Choosing who to learn from

The three departments meet to choose the era's role model from their three nominations. Each department makes its case, and they choose the one that will do the most for the user this era. If they cannot agree, the department holding the pen this sprint decides.

Write:
- "nominations": each department's nomination, with its name exactly as nominated and its case in one sentence.
- "choice": the name chosen, exactly as nominated; the department that nominated it; and the reason, in one or two sentences.
- "mission": what the product is for this era, in light of the role model, in one sentence of at most ${MISSION_WORDS} words, in "we". It is the company's own sentence and does not name the role model.
- "practices": exactly ${PRACTICES} practices to borrow, each one sentence a plan can act on with what the product already has: its pages, its record and its feature store.
- "places": exactly ${PLACES} places someone from the role model's world might have worked before joining, each a lowercase phrase beginning "a" or "an", such as "a public design archive". Name no real organization.
- "hires": the company grows each era. Each department hires exactly ${HIRES} people for roles this role model suggests, within its own field (Essence: clarity and focus; Growth: reach; Brand: identity). Each has a title, as it would appear on a business card, and a bio of one sentence that begins "Previously at" and one of the places.

Voice: "we", confident, specific and serious.${customer ? `\n\n${customer}` : ""}`;
}

export function identityMessage(ctx) {
  return `${intranetFirst(ctx)}Era ${ctx.era} begins with Sprint ${ctx.sprintNumber}. ${ctx.pen} holds the pen this sprint.

The vision, as written on the first day: "${ctx.vision}"
Not eligible (chosen in earlier eras): ${ctx.taken.length ? ctx.taken.join(", ") : "none"}.
${ctx.direction && ctx.direction !== "founding" ? `\n${customerHistory(ctx.customers)}\n${ctx.setter} sets the era's customer.\n` : ""}
The nominations:
${ctx.nominations.map((n) => `## ${n.department}\n${n.text}`).join("\n\n")}

Choose the era's role model${ctx.direction && ctx.direction !== "founding" ? " and write the era's customer" : ""}.`;
}

// Code's checks on the departments' choice.
// customer: { direction, customers, taken } from the second era on.
export function identityProblems(answer, { nominations, taken, customer = null }) {
  const p = [];
  if (customer && customer.direction !== "founding") p.push(...customerProblems(answer?.customer, customer));
  const noms = answer?.nominations ?? [];
  for (const d of ORDER) {
    const count = noms.filter((n) => n.department === d).length;
    if (count !== 1) p.push(`${d} must have exactly one nomination (it has ${count}).`);
  }
  for (const n of noms) {
    if (!n.name?.trim()) p.push(`${n.department}'s nomination has no name.`);
    if (taken.some((t) => same(t, n.name ?? ""))) p.push(`${n.name} was chosen in an earlier era.`);
  }
  if (nominations && noms.length && nominations.length !== noms.length) p.push("Every department's nomination is listed once.");
  const c = answer?.choice;
  const nominated = noms.find((n) => c && same(n.name ?? "", c.name ?? ""));
  if (!nominated) p.push("The choice must be one of the nominations, named exactly as nominated.");
  else if (nominated.department !== c.nominated_by) p.push(`${c.name} was nominated by ${nominated.department}, not ${c.nominated_by}.`);
  if (!c?.reason?.trim()) p.push("The choice needs a reason.");
  const m = answer?.mission ?? "";
  if (!m.trim()) p.push("The mission is missing.");
  if (words(m).length > MISSION_WORDS) p.push(`The mission is longer than ${MISSION_WORDS} words.`);
  if (c?.name && m.toLowerCase().includes(c.name.trim().toLowerCase())) p.push("The mission names the role model; it is the company's own sentence.");
  if ((answer?.practices ?? []).length !== PRACTICES) p.push(`There must be exactly ${PRACTICES} practices.`);
  const places = answer?.places ?? [];
  if (places.length !== PLACES) p.push(`There must be exactly ${PLACES} places.`);
  for (const pl of places) if (!/^an? \S/.test(pl)) p.push(`"${pl}" must be a lowercase phrase beginning "a" or "an".`);
  const hires = answer?.hires ?? [];
  for (const d of ORDER) {
    const count = hires.filter((h) => h.department === d).length;
    if (count !== HIRES) p.push(`${d} must hire exactly ${HIRES} people (it hires ${count}).`);
  }
  for (const h of hires) {
    if (!h.title?.trim() || h.title.length > 100) p.push(`Each hire needs a title of at most 100 characters.`);
    if (!/^Previously at \S/.test(h.bio ?? "")) p.push(`Each hire's bio begins "Previously at".`);
  }
  return [...new Set(p)];
}

// The era's choice, ready to plan with and to save. history: earlier sprints;
// staff: everyone hired so far.
export function identityFor(answer, { era, sprintNumber, nominations, history, staff, direction = directionFor(era) }) {
  const sentence = (t) => (/[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);
  const hires = ORDER.flatMap((d) => {
    const mine = answer.hires.filter((h) => h.department === d);
    const names = hireNames(sprintNumber, d, mine.length, history, staff);
    return mine.map((h, i) => ({
      name: names[i],
      department: d,
      title: h.title.trim(),
      bio: sentence(h.bio),
      joined_sprint: sprintNumber,
      era,
    }));
  });
  return {
    era,
    sprintNumber,
    name: answer.choice.name.trim(),
    nominated_by: answer.choice.nominated_by,
    reason: answer.choice.reason.trim(),
    mission: sentence(answer.mission),
    practices: answer.practices.map(sentence),
    places: answer.places.map((pl) => pl.trim().replace(/[.]$/, "")),
    nominations: ORDER.map((d) => {
      const listed = answer.nominations.find((n) => n.department === d);
      const raw = nominations.find((n) => n.department === d);
      return { department: d, name: listed.name.trim(), case: listed.case.trim(), sources: raw?.sources ?? [] };
    }),
    hires,
    customer: customerRecord(answer.customer, { era, sprintNumber, direction }),
  };
}

// The step itself: three nominations with web search, then the choice. Throws
// if the choice still breaks a rule after one retry, so the sprint is not
// planned and the next run tries again.
export async function chooseRoleModel({ sprintNumber, pen, state, routes, digest = "", model, log = () => {} }) {
  const era = eraOfSprint(sprintNumber);
  const roleModels = state.roleModels ?? [];
  const taken = takenNames(era, roleModels);
  const previous = roleModels.filter((r) => r.era < era).at(-1) ?? null;
  const history = state.sprints.filter((s) => s.number > 0);
  const staff = state.staff ?? [];
  const customers = (state.customers ?? []).filter((c) => c.era < era);
  const direction = directionFor(era);
  const customer = { direction, customers, taken: [...staff.map((s) => s.name), ...history.map((s) => s.pm_name).filter(Boolean)] };

  const nominations = [];
  for (const d of ORDER) {
    const ctx = { era, sprintNumber, department: d, vision: state.vision, previous, taken, routes, digest };
    const { text, sources } = await model.call({
      task: "nominate",
      ctx,
      system: nominateSystem(d),
      content: nominateMessage(ctx),
      search: SEARCHES,
      maxTokens: 4000,
    });
    nominations.push({ department: d, text, sources: sources.slice(0, 5) });
    log(`${d} nominates: ${text.split("\n")[0].slice(0, 120)}`);
  }

  const ctx = { era, sprintNumber, pen, vision: state.vision, taken, nominations, digest, direction, setter: setterFor(era), customers };
  let problems = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const feedback = problems.length
      ? `\n\nThe previous answer could not be accepted:\n${problems.map((p) => `- ${p}`).join("\n")}\nReturn a corrected answer.`
      : "";
    const answer = await model.call({
      task: "identity",
      ctx,
      system: identitySystem(direction),
      content: identityMessage(ctx) + feedback,
      schema: identitySchema(era),
      maxTokens: 6000,
    });
    problems = identityProblems(answer, { nominations, taken, customer });
    if (!problems.length) {
      const identity = identityFor(answer, { era, sprintNumber, nominations, history, staff, direction });
      log(`Era ${era}'s role model: ${identity.name} (nominated by ${identity.nominated_by}). Mission: "${identity.mission}"`);
      log(`New hires: ${identity.hires.map((h) => `${h.name} (${h.department})`).join(", ")}.`);
      log(`Era ${era}'s customer: ${identity.customer.segment}, with ${identity.customer.name} (set by ${identity.customer.set_by}).`);
      return identity;
    }
  }
  throw new Error(`Era ${era}'s role model could not be accepted: ${problems.join(" ")}`);
}
