// The team's board: every sprint's tickets as cards in four columns, Planned,
// Built, Shipped and Dropped. Code reads each card's column from the record
// (the tickets, the roadmap's events and the sprint's own times); nothing
// here writes to the record. loop/board.mjs mirrors the cards onto a GitHub
// project and keeps a picture of each sprint's board for the book.

export const STAGES = ["Planned", "Built", "Shipped", "Dropped"];

// The project's own fields, made if missing. Stage is the board's column.
export const FIELDS = [
  { name: "Stage", type: "SINGLE_SELECT", options: STAGES },
  { name: "Sprint", type: "NUMBER" },
  { name: "Ticket", type: "TEXT" },
  { name: "Department", type: "TEXT" },
  { name: "Kind", type: "TEXT" },
  { name: "Priority", type: "TEXT" },
  { name: "Estimate", type: "TEXT" },
];

export const STAGE_COLORS = { Planned: "GRAY", Built: "BLUE", Shipped: "GREEN", Dropped: "RED" };
export const STAGE_NOTES = {
  Planned: "In the sprint's plan, not built yet.",
  Built: "Built on the sprint's branch, waiting for the merge.",
  Shipped: "Merged and live.",
  Dropped: "Not in the sprint as it shipped; carried to the next roadmap.",
};

// ticket: a tickets row. events: every roadmap_events row (id order).
// sprint: the ticket's sprints row ({ built_at, shipped_at }).
//
// A feature ticket follows its roadmap item's events in its own sprint: built,
// then shipped, or carried back by the composition fallback. A sprint that
// finished building without it, or shipped without it, dropped it. An update
// ticket has no roadmap item; the fallback always keeps the update, so it
// follows the sprint.
export function stageOf(ticket, events, sprint) {
  const shipped = Boolean(sprint?.shipped_at);
  const built = Boolean(sprint?.built_at);
  if (!ticket.roadmap_id) return shipped ? "Shipped" : built ? "Built" : "Planned";

  const own = events.filter((e) => e.item_id === ticket.roadmap_id && e.sprint_number === ticket.sprint_number);
  if (own.some((e) => e.event === "shipped")) return "Shipped";
  const builtAt = own.filter((e) => e.event === "built").map((e) => Number(e.id));
  if (builtAt.length) {
    const last = Math.max(...builtAt);
    const takenBack = own.some((e) => e.event === "carried" && Number(e.id) > last);
    if (takenBack || shipped) return "Dropped";
    return "Built";
  }
  return built || shipped ? "Dropped" : "Planned";
}

const criteria = (t) => (Array.isArray(t.acceptance_criteria) ? t.acceptance_criteria : []);

// One card: what the project shows and what the snapshot draws.
export function cardFor(ticket, events, sprint) {
  const stage = stageOf(ticket, events, sprint);
  const lines = [ticket.description?.trim() ?? ""];
  if (criteria(ticket).length) lines.push("", "Acceptance criteria", ...criteria(ticket).map((c) => `- [${stage === "Shipped" ? "x" : " "}] ${c}`));
  if (ticket.roadmap_id) lines.push("", `Roadmap item ${ticket.roadmap_id}.`);
  return {
    ticket: ticket.id,
    sprint: ticket.sprint_number,
    title: ticket.title,
    body: lines.join("\n").trim(),
    stage,
    fields: {
      Stage: stage,
      Sprint: ticket.sprint_number,
      Ticket: ticket.id,
      Department: ticket.department ?? "",
      Kind: ticket.kind ?? "",
      Priority: ticket.priority ?? "",
      Estimate: ticket.estimate ?? "",
    },
  };
}

// Orders tickets the way a team reads them: by sprint, then by number.
export const ticketOrder = (a, b) => {
  const [, sa, na] = a.id.split("-").map(Number);
  const [, sb, nb] = b.id.split("-").map(Number);
  return sa - sb || na - nb || a.id.localeCompare(b.id);
};

// tickets, events, sprints: rows from the record.
export function cardsFor(tickets, events, sprints) {
  const bySprint = new Map(sprints.map((s) => [Number(s.number), s]));
  return [...tickets].sort(ticketOrder).map((t) => cardFor(t, events, bySprint.get(Number(t.sprint_number))));
}

// What a sync must do to bring the project to the cards.
//   existing: [{ itemId, ticket, values: { field: value } }] already on the project
//   fields: { name: { id, options?: { name: id } } }
// Returns { add: [card], set: [{ itemId?, ticket, fieldId, field, value }] }.
// An item to be added has no itemId yet; its values are set once it exists.
export function syncPlan(cards, existing, fields) {
  const byTicket = new Map(existing.filter((e) => e.ticket).map((e) => [e.ticket, e]));
  const add = [];
  const set = [];
  for (const card of cards) {
    const have = byTicket.get(card.ticket);
    if (!have) add.push(card);
    for (const [field, value] of Object.entries(card.fields)) {
      const f = fields[field];
      if (!f) continue;
      if (have && sameValue(have.values?.[field], value)) continue;
      if (!have && value === "") continue;
      if (f.options && !f.options[value]) continue;
      set.push({ itemId: have?.itemId, ticket: card.ticket, fieldId: f.id, field, value: f.options ? { singleSelectOptionId: f.options[value] } : typeof value === "number" ? { number: value } : { text: String(value) } });
    }
  }
  return { add, set };
}

const sameValue = (a, b) => (a ?? "") === (b ?? "") || Number(a) === b;

/* ---- the snapshot ---- */

const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// The board as it stood when a sprint shipped: that sprint's cards in their
// columns. Drawn plainly, as a team's planning tool looks, not in the
// product's era.
export function snapshotHtml({ sprint, cards, at, pr }) {
  const own = cards.filter((c) => c.sprint === sprint);
  const when = new Date(at).toISOString().slice(0, 10);
  const columns = STAGES.map((stage) => {
    const list = own.filter((c) => c.stage === stage);
    const items = list
      .map(
        (c) => `<article class="card">
  <div class="meta"><span class="key">${esc(c.ticket)}</span><span>${esc(c.fields.Priority)}</span><span>${esc(c.fields.Estimate)}</span></div>
  <h3>${esc(c.title)}</h3>
  <div class="tags"><span>${esc(c.fields.Department)}</span><span>${esc(c.fields.Kind)}</span></div>
</article>`,
      )
      .join("\n");
    return `<section class="col"><header><span class="dot ${stage.toLowerCase()}"></span><h2>${stage}</h2><span class="count">${list.length}</span></header>
<p class="note">${esc(STAGE_NOTES[stage])}</p>
${items || '<p class="empty">No cards.</p>'}</section>`;
  }).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sprint ${sprint} board</title><style>
* { box-sizing: border-box; margin: 0 }
body { font: 13px/1.4 -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; color: #1f2328; background: #f6f8fa; padding: 28px }
.top { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 20px }
.top h1 { font-size: 20px; font-weight: 600 }
.top span { color: #59636e }
.board { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; align-items: start }
.col { background: #eff2f5; border: 1px solid #d1d9e0; border-radius: 8px; padding: 10px }
.col header { display: flex; align-items: center; gap: 8px; margin-bottom: 4px }
.col h2 { font-size: 14px; font-weight: 600 }
.count { background: #d1d9e0; border-radius: 10px; padding: 0 7px; font-size: 12px }
.dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid }
.dot.planned { border-color: #818b98 } .dot.built { border-color: #0969da } .dot.shipped { border-color: #1a7f37 } .dot.dropped { border-color: #d1242f }
.note { color: #59636e; font-size: 12px; margin-bottom: 10px }
.card { background: #fff; border: 1px solid #d1d9e0; border-radius: 6px; padding: 10px 12px; margin-bottom: 8px }
.card h3 { font-size: 14px; font-weight: 600; margin: 4px 0 8px }
.meta, .tags { display: flex; gap: 8px; color: #59636e; font-size: 12px }
.key { font-family: ui-monospace, SFMono-Regular, Menlo, monospace }
.tags span { border: 1px solid #d1d9e0; border-radius: 10px; padding: 0 8px }
.empty { color: #818b98; font-size: 12px; padding: 4px 0 6px }
</style></head><body>
<div class="top"><h1>Sprint ${sprint}</h1><span>${own.length} tickets${pr ? ` · pull request #${pr}` : ""} · shipped ${when}</span></div>
<div class="board">
${columns}
</div>
</body></html>`;
}
