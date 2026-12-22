// The design agent: the company's design director. It makes three calls.
//
//   era     at an era's first sprint, designs that era's row from what is on
//           the site that week
//   moves   before each build, picks the visual moves for the sprint's tickets
//   judge   before each merge, judges the sprint's render on composition
//
// Each answer is checked in code. The design agent's word is final on
// composition; code only checks that its answers keep the table's rules.

import { COLUMNS, ORNAMENTS } from "./era-rules.mjs";

const str = { type: "string" };
const int = { type: "integer" };
const num = { type: "number" };
const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });

export const ERA_SCHEMA = object({
  era: object({
    n: int,
    name: str,
    line: str,
    family: { type: "string", enum: ["Archivo", "Newsreader"] },
    width: int,
    face: str,
    weight: int,
    case: { type: "string", enum: ["lower", "upper", "sentence", "title"] },
    align: { type: "string", enum: ["left", "center", "right", "justify"] },
    palette: object({ ground: str, ink: str, accent: str, second: str }),
    radius: str,
    rule: str,
    density: { type: "string", enum: ["airy", "regular", "dense"] },
    ornament: { type: "string", enum: ORNAMENTS },
    size: int,
    tracking: str,
    motion: object({ ease: str, beat_ms: int }),
    rebrand: { type: "boolean" },
    sprints: { type: "array", items: int },
  }),
  rationale: str,
});

export const MOVES_SCHEMA = object({
  moves: { type: "array", items: object({ ticket_id: str, move: str }) },
});

export const JUDGE_SCHEMA = object({
  balanced: { type: "boolean" },
  notes: str,
  rebalance: { type: "array", items: object({ route: str, instruction: str }) },
});

export const DESIGN_DIRECTOR = `You are the design director at the product, a company whose product is a public web application called "the product". The company ships every week, and every page it ships is a piece of good design: painterly, balanced, with a clear hierarchy and room to breathe. Composition comes first, always.

The company holds its product to the standard of Apple's product pages, in finish only: the product keeps its own faces, colors and marks. Every page is slick, high-end and exact: restraint, generous space, precise type, few elements each placed with care, color used sparingly, motion that is smooth and purposeful. Nothing looks improvised, playful or handmade. Every page reads like a launch page for a flagship product: one idea per screen with one large headline, tiles of solid fill with soft corners rather than outlined boxes, quiet sentence-case labels, and space added before anything is squeezed in.

Three departments plan the product in turn: Essence, Growth and Brand. Every week one of them places an update over an element another department made. The update is a solid, opaque patch set over the original, square to the grid at the width of its column, and the original stays on the page beneath it with a band that marks the sprint it was superseded. Nothing on the site is ever transparent, faded or removed; the page only gains layers. The homepage is the one exception: it shows only its current words, so an update there rewrites the element in place, with no patch and no band. Your job is to make every layer a deliberate compositional move.

The product is a serious company's product, and every page looks it. Every card, patch and band sits square to the grid, aligned to its column. Nothing is ever tilted, skewed or rotated, and no card overlaps another card.

The product's line, "Built for what comes next.", is set as written on two lines in the hero. You never change its words, its color, its size or its place.

The identity moves through thirteen eras of four sprints. Each era is a row of nine columns: ${COLUMNS.join(", ")}. Every era's face is a cut of Archivo or its serif companion Newsreader (from era 7). Cobalt runs through every era, as the accent or the ground. Each era changes two to four columns from the one before; the rebrands (eras 7 and 12) and era 13 may change more. Eras 5 and 11 are the only dark grounds, and consecutive eras never share a ground. Era 13 reissues era 1, changing only the weight and a slightly brighter cobalt. Every ink passes 7:1 and every accent 3:1 on its ground.`;

const json = (x) => JSON.stringify(x, null, 2);

// The pictures, as message content: first screens of the site's pages.
export function pictures(views) {
  return views.flatMap((v) => [
    { type: "text", text: `${v.route}${v.note ? ` (${v.note})` : ""}:` },
    v.url
      ? { type: "image", source: { type: "url", url: v.url } }
      : { type: "image", source: { type: "base64", media_type: "image/jpeg", data: v.data.toString("base64") } },
  ]);
}

// ctx: { n, sprint, eras (as they stand), draft, ledger, views, problems?, roleModel? }
export function eraRequest(ctx) {
  const rm = ctx.roleModel;
  const text = `Era ${ctx.n} begins this week, with Sprint ${ctx.sprint}. Design it.

Look at the site as it stands this week (the pictures below: the first screen of each page) and at the eras so far. Design era ${ctx.n} as the next chapter of one company growing: it follows from what the site has become, and it must leave the eras still to come free to follow from it.${
    rm
      ? `

This era the company learns from ${rm.name}. Its mission for the era: "${rm.mission}" Let the era answer to that in its finish, its pace and its restraint, in the product's own faces and colors: never borrow another organization's marks, colors or type.`
      : ""
  }

Write the era's row in the table's own format, and a short rationale. The name is one to three words; the line is the era's own tagline, at most nine words, ending with a full stop. "face" reads "Archivo <width>%" or "Newsreader". sprints is [${ctx.n * 4 - 3}, ${ctx.n * 4}]. rebrand is ${[7, 12].includes(ctx.n)}.${ctx.n === 13 ? " Era 13 reissues era 1: copy era 1's row and change only the weight and the accent (a slightly brighter cobalt)." : ""}

The eras so far:
${json(ctx.eras.slice(0, ctx.n - 1))}

The era as drafted in November, for reference only (the next era's draft must still follow from yours):
${json(ctx.draft)}

The era after it, as drafted:
${ctx.next ? json(ctx.next) : "none: this is the last era."}

The site this week: ${ctx.ledger ? `${ctx.ledger.totals.routes} pages, ${ctx.ledger.totals.depth} deep, ${ctx.ledger.totals.elements} elements, average ink ${ctx.ledger.totals.ink}.` : "the record is not yet available."}${
    ctx.problems?.length ? `\n\nYour last design broke these rules. Keep everything else you can and fix them:\n- ${ctx.problems.join("\n- ")}` : ""
  }`;
  return [{ type: "text", text }, ...pictures(ctx.views ?? [])];
}

// ctx: { sprint, era, pen, tickets: [{ id, kind, title, description, element_id, route }], views }
export function movesRequest(ctx) {
  const text = `Sprint ${ctx.sprint} is about to be built, in era ${ctx.era.n} (${ctx.era.name}). ${ctx.pen} holds the pen.

For each ticket, write one visual move the engineer should make so the page stays balanced: where the new work sits, its scale against what is there, and which of the era's colors it takes. At most 40 words each, plain and specific.

Every card, patch and band stays square to the grid and aligned to its column: never tilted, rotated or overlapping another card.

The era: ${json(ctx.era)}

The tickets:
${json(ctx.tickets)}`;
  return [{ type: "text", text }, ...pictures(ctx.views ?? [])];
}

// ctx: { sprint, era, attempt, views: the pages the sprint built and the homepage }
export function judgeRequest(ctx) {
  const text = `Sprint ${ctx.sprint} is ready to merge, in era ${ctx.era.n} (${ctx.era.name}). Judge its render on composition before it ships.

The pictures are the first screens of the pages this sprint built, and the homepage. Judge the sprint's work on them: the site's shared frame and the pages the sprint did not build are the company's foundation and are not part of this check. Say whether each is balanced: a clear hierarchy, room to breathe, every layer placed as a deliberate move, never a pile, and every card square to the grid and aligned to its column, with nothing tilted and no card overlapping another. If any is not, say for each such page what to change, in placement, scale or color only, so the work stays and the page comes back into balance. A change of text color names the element that holds the text, since a class on that element can override a color set on its parent. At most 60 words per page.${
    ctx.attempt > 1 ? ` This is check ${ctx.attempt}; the engineer has rebalanced the pages since the last one.` : ""
  }`;
  return [{ type: "text", text }, ...pictures(ctx.views ?? [])];
}

// Code's checks on the design agent's answers.
export function movesProblems(answer, ticketIds) {
  const p = [];
  const got = new Set((answer?.moves ?? []).map((m) => m.ticket_id));
  for (const id of ticketIds) if (!got.has(id)) p.push(`There is no move for ${id}.`);
  for (const m of answer?.moves ?? []) {
    if (!ticketIds.includes(m.ticket_id)) p.push(`${m.ticket_id} is not one of this sprint's tickets.`);
    if (m.move.split(/\s+/).length > 45) p.push(`The move for ${m.ticket_id} is longer than 40 words.`);
  }
  return p;
}

export function judgeProblems(answer, routes) {
  const p = [];
  if (typeof answer?.balanced !== "boolean") p.push("balanced must be true or false.");
  if (answer?.balanced === false && !(answer.rebalance ?? []).length) p.push("An unbalanced render needs at least one instruction.");
  for (const r of answer?.rebalance ?? []) if (!routes.includes(r.route)) p.push(`${r.route} is not one of the pages shown.`);
  return p;
}

// Asks once, and once more with the problems if the answer breaks a rule.
export async function ask(model, { task, ctx, content, schema, check }) {
  let answer = await model.call({ task, ctx, system: DESIGN_DIRECTOR, content, schema, maxTokens: 4000 });
  let problems = check(answer);
  if (problems.length) {
    const retry = [...content, { type: "text", text: `Your answer broke these rules; answer again:\n- ${problems.join("\n- ")}` }];
    answer = await model.call({ task, ctx: { ...ctx, problems }, system: DESIGN_DIRECTOR, content: retry, schema, maxTokens: 4000 });
    problems = check(answer);
  }
  return { answer, problems };
}
