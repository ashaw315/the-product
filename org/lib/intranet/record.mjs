// The company's record, as its people read it: pages that code assembles each
// sprint from what the database already holds. No model writes them, so they
// cost nothing and never disagree with the record.
//
// readRecord(db) reads the rows; recordPages(record) writes the pages. Each
// part is read on its own, and a part that cannot be read (a table not yet
// made, a query that fails) is left out, so the record never stops a plan.

import { ORDER } from "../departments.mjs";

export const DECISIONS_SHOWN = 8;
export const WORDS_SHOWN = 6;
export const STATEMENTS_SHOWN = 3;

const PARTS = {
  sprints: `select s.number, s.department, s.pm_name, s.pm_title, s.prd->>'title' as title,
                   s.prd->>'problem_statement' as problem, s.user_research, s.built_at, s.shipped_at,
                   (select count(*)::int from tickets t where t.sprint_number = s.number) as tickets
              from sprints s where s.number > 0 order by s.number`,
  updates: `select v.sprint_number, v.department, v.element_id, t.title
              from reversals v left join tickets t on t.id = v.ticket_id order by v.sprint_number`,
  carried: `select e.sprint_number, i.id, i.title
              from roadmap_events e join roadmap_items i on i.id = e.item_id
             where e.event = 'carried' order by e.sprint_number, i.id`,
  shipped: `select e.sprint_number, count(*)::int as n from roadmap_events e where e.event = 'shipped' group by e.sprint_number`,
  checks: `select sprint_number, count(*)::int as checks, bool_or(fallback) as fallback,
                  (array_agg(balanced order by attempt desc))[1] as balanced
             from compositions group by sprint_number`,
  counts: `select (select count(distinct item_id)::int from roadmap_events where event = 'shipped') as features,
                  (select count(*)::int from hits) as visits,
                  (select count(*)::int from hits where created_at > now() - interval '7 days') as visits_week,
                  (select count(*)::int from tests) as tests,
                  (select count(*)::int from tests where passing) as tests_passing`,
  pages: `select sprint_number, routes, depth, elements, flows from ledger order by sprint_number desc limit 1`,
  presses: `select collection, count(*)::int as n from store.entries where source = 'visitor'
             group by collection order by n desc, collection limit 6`,
  staff: `select name, department, title, joined_sprint from staff order by joined_sprint, name`,
  roleModels: `select era, sprint_number, name, mission, practices from role_models order by era`,
  customers: `select era, sprint_number, set_by, direction, segment, name, role, problem from customers order by era`,
  campaigns: `select era, sprint_number, category, headline, line, placement from campaigns order by era`,
  restatements: `select sprint_number, department, statement, name from restatements order by sprint_number`,
};

export async function readRecord(db) {
  const record = {};
  await Promise.all(
    Object.entries(PARTS).map(async ([part, sql]) => {
      try {
        record[part] = await db.query(sql);
      } catch {
        record[part] = null;
      }
    }),
  );
  return record;
}

const clip = (text, words) => {
  const w = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  return w.length > words ? `${w.slice(0, words).join(" ")} ...` : w.join(" ");
};

// The record as pages of plain text, each with a heading. Parts that could not
// be read are left out.
export function recordPages(r) {
  const pages = [];
  const sprints = r.sprints ?? [];
  const last = sprints.at(-1);

  if (r.counts?.length) {
    const c = r.counts[0];
    const lines = [
      `- Sprints completed: ${sprints.filter((s) => s.shipped_at).length} shipped of ${sprints.length} planned.`,
      `- Roadmap items shipped: ${(r.shipped ?? []).reduce((sum, x) => sum + x.n, 0)}.`,
      `- Features shipped, as the site counts them (getFeatureCount): ${c.features}.`,
      `- Visits: ${c.visits} in all, ${c.visits_week} in the last seven days.`,
      `- Tests on record: ${c.tests}, ${c.tests_passing} passing.`,
    ];
    if (r.pages?.length) {
      const p = r.pages[0];
      lines.push(`- Pages at the release of Sprint ${p.sprint_number}: ${p.routes}, ${p.depth} deep, ${p.flows} reached only through another page, ${p.elements} elements.`);
    }
    if (r.presses) {
      lines.push(
        r.presses.length
          ? `- Presses by visitors, by collection: ${r.presses.map((p) => `${p.collection} ${p.n}`).join(", ")}.`
          : "- Presses by visitors: none yet.",
      );
    }
    pages.push({ title: "Numbers", text: lines.join("\n") });
  }

  if (sprints.length) {
    const updates = new Map((r.updates ?? []).map((u) => [u.sprint_number, u]));
    const shipped = new Map((r.shipped ?? []).map((s) => [s.sprint_number, s.n]));
    const checks = new Map((r.checks ?? []).map((c) => [c.sprint_number, c]));
    const carried = (n) => (r.carried ?? []).filter((c) => c.sprint_number === n);
    const lines = sprints.slice(-DECISIONS_SHOWN).map((s) => {
      const u = updates.get(s.number);
      const k = checks.get(s.number);
      const moved = carried(s.number + 1);
      const parts = [
        `Sprint ${s.number} (${s.department}, led by ${s.pm_name}): "${s.title}". ${s.tickets} tickets.`,
        s.problem ? `Problem: ${clip(s.problem, 45)}` : null,
        u ? `Update: ${u.department} placed "${u.title ?? u.element_id}" over ${u.element_id}.` : null,
        shipped.has(s.number) ? `${shipped.get(s.number)} roadmap items shipped.` : null,
        k ? `Design checks: ${k.checks}${k.fallback ? ", merged on the fallback" : k.balanced ? ", balanced" : ""}.` : null,
        moved.length ? `Moved to Sprint ${s.number + 1}: ${moved.map((m) => m.title).join("; ")}.` : null,
        s.shipped_at ? "Shipped." : s.built_at ? "Built, not yet shipped." : "Planned.",
      ];
      return `- ${parts.filter(Boolean).join(" ")}`;
    });
    pages.push({ title: "Decisions, sprint by sprint", text: lines.join("\n") });

    const said = sprints.filter((s) => s.user_research).slice(-WORDS_SHOWN);
    if (said.length) {
      pages.push({
        title: "The user's words, week by week",
        text: said.map((s) => `- Sprint ${s.number}: "${clip(s.user_research, 90)}"`).join("\n"),
      });
    }
  }

  if (r.staff || sprints.length) {
    const lines = ORDER.map((d) => {
      const leads = [...new Set(sprints.filter((s) => s.department === d).map((s) => s.pm_name))];
      const hired = (r.staff ?? []).filter((p) => p.department === d);
      const people = [
        ...leads.map((name) => {
          const led = sprints.filter((s) => s.pm_name === name).map((s) => s.number);
          return `${name} (led Sprint${led.length > 1 ? "s" : ""} ${led.join(", ")})`;
        }),
        ...hired.filter((p) => !leads.includes(p.name)).map((p) => `${p.name}, ${p.title} (joined Sprint ${p.joined_sprint})`),
      ];
      return `- ${d}: ${people.length ? people.join("; ") : "no one on the record yet"}.`;
    });
    if (last) lines.push(`- Leading now: ${last.pm_name}, ${last.pm_title} (${last.department}, Sprint ${last.number}).`);
    pages.push({ title: "The org", text: lines.join("\n") });
  }

  if (r.roleModels?.length) {
    pages.push({
      title: "Eras and role models",
      text: r.roleModels
        .map((m) => {
          const practices = Array.isArray(m.practices) ? m.practices : JSON.parse(m.practices || "[]");
          return `- Era ${m.era} (chosen in Sprint ${m.sprint_number}): ${m.name}. Mission: "${m.mission}" Practices: ${practices.join(" ")}`;
        })
        .join("\n"),
    });
  }

  if (r.customers?.length) {
    const how = { founding: "our founding customer", widen: "widened by Growth", reframe: "described anew by Brand", return: "returned to by Essence" };
    const current = r.customers.at(-1);
    pages.push({
      title: "Who we build for",
      text: [
        `Our customer now: ${current.segment}, with ${current.name} standing for them (era ${current.era}). We still build for every customer before them.`,
        ...r.customers.map(
          (c) => `- Era ${c.era}, set in Sprint ${c.sprint_number}, ${how[c.direction] ?? c.set_by}: ${c.segment}. ${c.name}: ${c.role} ${c.problem}`,
        ),
      ].join("\n"),
    });
  }

  if (r.campaigns?.length) {
    const current = r.campaigns.at(-1);
    pages.push({
      title: "Our category and campaigns",
      text: [
        `Our category now: ${current.category} (era ${current.era}). It leads the homepage, and Brand renames it every era.`,
        ...r.campaigns.map(
          (c) => `- Era ${c.era}, named in Sprint ${c.sprint_number}: ${c.category}. Poster (${c.placement.toLowerCase()}): "${c.headline}" ${c.line}`,
        ),
      ].join("\n"),
    });
  }

  if (r.restatements?.length) {
    const lines = ORDER.flatMap((d) =>
      r.restatements
        .filter((x) => x.department === d)
        .slice(-STATEMENTS_SHOWN)
        .map((x) => `- ${d}, Sprint ${x.sprint_number}: "${clip(x.statement, 60)}"${x.name ? ` (name: ${x.name})` : ""}`),
    );
    pages.push({ title: "What each department has said about the vision", text: lines.join("\n") });
  }

  return pages;
}
