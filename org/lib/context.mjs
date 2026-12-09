// Reads everything a sprint's plan needs from the database.

import { withStatus } from "./roadmap.mjs";
import { onSite } from "./targets.mjs";

export async function readState(db) {
  const sprints = await db.query(
    `select number, department, pm_name, pm_title, pm_bio, prd->>'title' as title,
            prd->>'vision_statement' as vision, built_at
       from sprints order by number`,
  );
  if (!sprints.length || sprints[0].number !== 0) {
    throw new Error("Sprint 0 is missing. Seed it with db/seed-sprint-0.sql first.");
  }

  const [restatements, items, events, elements, updates, roleModels, staff, customers, campaigns] = await Promise.all([
    db.query(`select sprint_number, department, statement, name, same_product
                from restatements order by sprint_number`),
    db.query(`select id, title, description, department, sprint_planned, route, builds_on
                from roadmap_items order by id`),
    db.query(`select item_id, sprint_number, event from roadmap_events order by id`),
    db.query(
      `select e.id, e.route, e.label, e.department, e.made_sprint, e.first_screen, e.locked, e.roadmap_id,
              r.ink, r.reach, coalesce(r.era, 1) as era,
              (select count(*)::int from reversals v where v.element_id = e.id) as update_count,
              (select max(v.sprint_number) from reversals v where v.element_id = e.id) as last_updated
         from elements e
         left join lateral (
           select ink, reach, era from element_readings er
            where er.element_id = e.id order by er.sprint_number desc limit 1
         ) r on true
        order by e.id`,
    ),
    db.query(`select sprint_number, element_id from reversals order by sprint_number`),
    db.query(`select era, sprint_number, name, mission, practices, places from role_models order by era`),
    db.query(`select name, department, title, bio, joined_sprint from staff order by joined_sprint, name`),
    db.query(`select era, sprint_number, set_by, direction, segment, name, role, problem, reason from customers order by era`),
    db.query(`select era, sprint_number, category, category_reason, headline, line, placement, url from campaigns order by era`),
  ]);

  const last = sprints.at(-1);
  return {
    sprints,
    last,
    vision: sprints[0].vision,
    restatements,
    items: withStatus(items, events),
    // Only the elements still on the site can be updated (targets.mjs).
    elements: onSite(elements.map((e) => ({ ...e, ink: num(e.ink), reach: num(e.reach) }))),
    updates,
    roleModels,
    staff,
    customers,
    campaigns,
  };
}

// The previous sprint's tickets, each marked with whether it shipped in that
// sprint. A roadmap ticket shipped when its item has a shipped event in that
// sprint; one that didn't was carried to the next. A ticket with no roadmap
// item (the sprint's update) shipped with the sprint itself. The release notes
// are written from this, so they announce only what shipped.
export const PREVIOUS_TICKETS_SQL = `select t.id, t.title,
       case when t.roadmap_id is null
            then exists (select 1 from sprints s where s.number = t.sprint_number and s.shipped_at is not null)
            else exists (select 1 from roadmap_events e
                          where e.item_id = t.roadmap_id and e.event = 'shipped' and e.sprint_number = t.sprint_number)
       end as shipped
  from tickets t where t.sprint_number = $1 order by t.id`;

export async function previousTickets(db, sprintNumber) {
  return db.query(PREVIOUS_TICKETS_SQL, [sprintNumber]);
}

// The ticket each open roadmap item was first planned with, so a carried
// item keeps its original description and acceptance criteria.
export async function originalTickets(db, itemIds) {
  if (!itemIds.length) return [];
  return db.query(
    `select distinct on (roadmap_id) roadmap_id, title, description, acceptance_criteria, estimate
       from tickets where roadmap_id = any($1) order by roadmap_id, sprint_number`,
    [itemIds],
  );
}

// The homepage as it looked in the two most recent sprints, older first: one
// picture a sprint, its first screen where there is one, else the full page.
// A sprint records the homepage in several kinds (PDF, archive link and so
// on), and only pictures go to the user.
export const HOMEPAGE_CAPTURES_SQL = `select sprint_number, image_url from (
    select distinct on (sprint_number) sprint_number, image_url
      from captures where page = '/' and kind in ('view', 'png')
     order by sprint_number desc, (kind = 'view') desc, captured_at desc
  ) latest order by sprint_number desc limit 2`;

export async function recentHomepageCaptures(db) {
  const rows = await db.query(HOMEPAGE_CAPTURES_SQL);
  return rows.reverse();
}

const num = (v) => (v === null || v === undefined ? null : Number(v));
