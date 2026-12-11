// Writes a planned sprint to the database in one transaction: the sprint
// (with the release notes for the sprint before it), its tickets and their requirements, the three restatements, the roadmap's
// new items and events, the update and, in the launch sprint, Brand's press
// release, and at an era's first plan, the role model the departments chose
// and the people they hired. If anything fails, nothing is written.

export async function savePlan(db, plan) {
  const n = plan.sprintNumber;
  await db.transaction(async (tx) => {
    await tx.query(
      `insert into sprints (number, department, pm_name, pm_title, pm_bio, prd, standup_notes, release_notes, user_research)
       values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)`,
      [
        n,
        plan.department,
        plan.lead.name,
        plan.lead.title,
        plan.lead.bio,
        JSON.stringify(plan.prd),
        plan.standup_notes,
        plan.release_notes_previous, // each sprint's row carries the release notes for the sprint before it
        plan.research,
      ],
    );

    for (const item of plan.newItems) {
      await tx.query(
        `insert into roadmap_items (id, title, description, department, sprint_planned, route, builds_on)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [item.id, item.title, item.description, item.department, item.sprint_planned, item.route, item.builds_on],
      );
      await tx.query(`insert into roadmap_events (item_id, sprint_number, event) values ($1, $2, 'planned')`, [item.id, n]);
    }
    for (const id of plan.carried) {
      await tx.query(`insert into roadmap_events (item_id, sprint_number, event) values ($1, $2, 'carried')`, [id, n]);
    }

    for (const t of plan.tickets) {
      await tx.query(
        `insert into tickets (id, sprint_number, title, description, acceptance_criteria, priority, estimate,
                              kind, department, element_id, roadmap_id)
         values ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11)`,
        [t.id, n, t.title, t.description, JSON.stringify(t.acceptance_criteria), t.priority, t.estimate, t.kind, t.department, t.element_id, t.roadmap_id],
      );
    }

    for (const r of plan.requirements) {
      await tx.query(
        `insert into ticket_requirements (ticket_id, department, property, note) values ($1, $2, $3, $4)`,
        [r.ticket_id, r.department, r.property, r.note],
      );
    }

    for (const r of plan.restatements) {
      await tx.query(
        `insert into restatements (sprint_number, department, statement, word_count, name, same_product)
         values ($1, $2, $3, $4, $5, $6)`,
        [n, r.department, r.statement, r.word_count, r.name, r.same_product],
      );
    }

    if (plan.update) {
      await tx.query(`insert into reversals (sprint_number, element_id, department, ticket_id) values ($1, $2, $3, $4)`, [
        n,
        plan.update.element_id,
        plan.department,
        plan.update.ticket_id,
      ]);
      if (plan.update.roadmap_id) {
        await tx.query(`insert into roadmap_events (item_id, sprint_number, event) values ($1, $2, 'reversed')`, [
          plan.update.roadmap_id,
          n,
        ]);
      }
    }

    if (plan.identity) {
      const r = plan.identity;
      await tx.query(
        `insert into role_models (era, sprint_number, name, nominated_by, reason, mission, practices, places, nominations)
         values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9::jsonb)`,
        [r.era, n, r.name, r.nominated_by, r.reason, r.mission, JSON.stringify(r.practices), JSON.stringify(r.places), JSON.stringify(r.nominations)],
      );
      for (const h of r.hires) {
        await tx.query(
          `insert into staff (name, department, title, bio, joined_sprint, era) values ($1, $2, $3, $4, $5, $6)`,
          [h.name, h.department, h.title, h.bio, n, r.era],
        );
      }
      if (r.customer) {
        const c = r.customer;
        await tx.query(
          `insert into customers (era, sprint_number, set_by, direction, segment, name, role, problem, reason)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [c.era, n, c.set_by, c.direction, c.segment, c.name, c.role, c.problem, c.reason],
        );
      }
    }

    if (plan.campaign) {
      const c = plan.campaign;
      await tx.query(
        `insert into campaigns (era, sprint_number, department, category, category_reason, headline, line, placement, url)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [c.era, n, c.department, c.category, c.category_reason, c.headline, c.line, c.placement, c.url],
      );
    }

    if (plan.announcement) {
      const a = plan.announcement;
      await tx.query(
        `insert into announcements (sprint_number, department, published_on, headline, subhead, body, quote, quote_name, quote_title, about)
         values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10)`,
        [n, a.department, a.published_on, a.headline, a.subhead, JSON.stringify(a.body), a.quote, a.quote_name, a.quote_title, a.about],
      );
    }
  });
}
