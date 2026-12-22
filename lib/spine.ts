import { sql } from "./db";

// /changelog — every shipped sprint, newest first. A sprint's release notes are
// written by the next sprint's plan and stored on that next row, so they are
// read from number + 1 and stay empty until that plan lands.
export async function getReleaseNotes() {
  return sql`
    select s.number, s.prd->>'title' as title, s.prd->>'vision_statement' as vision,
           s.department, s.shipped_at, n.release_notes
    from sprints s
    left join sprints n on n.number = s.number + 1
    where s.number > 0 and s.shipped_at is not null
    order by s.number desc
  `;
}

// /roadmap — every initiative, by sprint.
export async function getRoadmap() {
  return sql`
    select
      number,
      prd->>'title' as title,
      prd->>'vision_statement' as vision,
      shipped_at is not null as shipped
    from sprints
    where number > 0
    order by number desc
  `;
}

// /roadmap — every item on the append-only roadmap, with where it stands now:
// its latest event (planned, built, carried or shipped) and the sprint it
// happened in. Empty if the roadmap tables don't exist yet.
export type RoadmapItem = {
  id: string;
  title: string;
  description: string | null;
  department: string | null;
  sprint_planned: number;
  route: string | null;
  state: string;
  state_sprint: number;
};

export async function getRoadmapItems(): Promise<RoadmapItem[]> {
  try {
    return (await sql`
      select i.id, i.title, i.description, i.department, i.sprint_planned, i.route,
             coalesce(l.event, 'planned') as state,
             coalesce(l.sprint_number, i.sprint_planned)::int as state_sprint
      from roadmap_items i
      left join lateral (
        select e.event, e.sprint_number from roadmap_events e
        where e.item_id = i.id
        order by e.id desc limit 1
      ) l on true
      order by i.sprint_planned desc, i.id
    `) as RoadmapItem[];
  } catch {
    return [];
  }
}

// /org — everyone at the company: the leads of record and the people each
// era's departments hired. Nobody leaves. The lead of the newest sprint is
// leading; everyone else is on their department's staff, with the title they
// hold now and the sprint they joined in. Hires only, before the staff table
// exists.
export type Person = {
  name: string;
  department: string;
  title: string;
  bio: string;
  joined_sprint: number;
  leading: boolean;
};

export async function getOrg(): Promise<Person[]> {
  try {
    return (await sql`
      with latest as (select coalesce(max(number), 0) as n from sprints),
      leads as (
        select pm_name as name,
               min(department) as department,
               (array_agg(pm_title order by number desc))[1] as title,
               (array_agg(pm_bio order by number))[1] as bio,
               min(number) as first_led,
               max(number) as last_led
        from sprints
        where number > 0 and pm_name is not null
        group by pm_name
      )
      select coalesce(l.name, s.name) as name,
             coalesce(l.department, s.department) as department,
             coalesce(l.title, s.title) as title,
             coalesce(s.bio, l.bio) as bio,
             least(s.joined_sprint, l.first_led)::int as joined_sprint,
             coalesce(l.last_led = (select n from latest), false) as leading
      from leads l
      full join staff s on s.name = l.name
      order by joined_sprint, name
    `) as Person[];
  } catch {
    return (await sql`
      with latest as (select coalesce(max(number), 0) as n from sprints)
      select pm_name as name,
             min(department) as department,
             (array_agg(pm_title order by number desc))[1] as title,
             (array_agg(pm_bio order by number))[1] as bio,
             min(number)::int as joined_sprint,
             max(number) = (select n from latest) as leading
      from sprints
      where number > 0 and pm_name is not null
      group by pm_name
      order by joined_sprint, name
    `) as Person[];
  }
}

// /eras — the role model each era's departments chose, oldest first. Empty
// before the first is chosen, or while the table does not exist.
export type RoleModel = {
  era: number;
  sprint_number: number;
  name: string;
  nominated_by: string;
  reason: string;
  mission: string;
  practices: string[];
  nominations: { department: string; name: string; case: string }[];
};

export async function getRoleModels(): Promise<RoleModel[]> {
  try {
    return (await sql`
      select era, sprint_number, name, nominated_by, reason, mission, practices, nominations
      from role_models
      order by era
    `) as RoleModel[];
  } catch {
    return [];
  }
}

// /eras — who each era's product was built for, oldest first. Every profile is
// kept. Empty before the first is set, or while the table does not exist.
export type Customer = {
  era: number;
  sprint_number: number;
  set_by: string;
  direction: string;
  segment: string;
  name: string;
  role: string;
  problem: string;
};

export async function getCustomers(): Promise<Customer[]> {
  try {
    return (await sql`
      select era, sprint_number, set_by, direction, segment, name, role, problem
      from customers
      order by era
    `) as Customer[];
  } catch {
    return [];
  }
}

// /app: every sprint as a run of the product's work, newest first: when it was
// planned, built and shipped, how many tasks it planned and its release notes
// (written by the next sprint's plan, so read from number + 1).
export type Run = {
  number: number;
  title: string | null;
  department: string | null;
  lead: string | null;
  planned_at: string | Date | null;
  built_at: string | Date | null;
  shipped_at: string | Date | null;
  researched: boolean;
  tasks: number;
  release_notes: string | null;
};

export async function getRuns(): Promise<Run[]> {
  return (await sql`
    select s.number, s.prd->>'title' as title, s.department, s.pm_name as lead,
           s.created_at as planned_at, s.built_at, s.shipped_at,
           (s.user_research is not null) as researched,
           (select count(*)::int from tickets t where t.sprint_number = s.number) as tasks,
           n.release_notes
    from sprints s
    left join sprints n on n.number = s.number + 1
    where s.number > 0
    order by s.number desc
  `) as Run[];
}

// /specs and /specs/[sprint]
export async function getSprintList() {
  return sql`
    select number, prd->>'title' as title, pm_name
    from sprints
    where number > 0
    order by number desc
  `;
}

export async function getSpec(n: number) {
  const rows = await sql`select * from sprints where number = ${n}`;
  if (!rows[0]) return null;
  const tickets = await sql`
    select id, title, description, acceptance_criteria, priority, estimate, kind, roadmap_id
    from tickets where sprint_number = ${n} order by id
  `;
  return { ...rows[0], tickets };
}

// /status — the documentary list of green tests, newest first.
export async function getTestNames() {
  return sql`
    select sprint_number, name
    from tests
    where passing = true
    order by id desc
    limit 1000
  `;
}

// /research — the user's own words over time, oldest first.
export async function getResearch() {
  return sql`
    select number, user_research, created_at
    from sprints
    where number > 0 and user_research is not null
    order by number asc
  `;
}

// /evolution — every captured page state, newest sprint first.
export async function getCaptures() {
  return sql`
    select sprint_number, page, image_url, captured_at
    from captures
    where kind = 'png'
    order by sprint_number desc, page asc
  `;
}

// /eras: the newest sprint planned, so the page shows the eras that have arrived.
export async function getCurrentSprint(): Promise<number> {
  const rows = (await sql`select coalesce(max(number), 0)::int as n from sprints`) as { n: number }[];
  return rows[0]?.n ?? 0;
}

// /press — the company's press releases, newest first.
export async function getAnnouncements() {
  return sql`
    select sprint_number, department, published_on::text as published_on, headline, subhead, body,
           quote, quote_name, quote_title, about
    from announcements
    order by sprint_number desc
  `;
}

// /press — roadmap items that were announced for a sprint but carried to the
// next one, so a release can note what moved. Empty if the tables are missing.
export async function getCarriedItems(): Promise<
  { sprint_number: number; id: string; title: string; department: string }[]
> {
  // An item is set aside in a sprint when its build there was taken back (a
  // "carried" event right after a "built" one) and it did not ship in that
  // same sprint. A plan that carries an item into the next sprint also writes
  // "carried"; that one follows another "carried", so it is not counted twice.
  try {
    return (await sql`
      select distinct on (e.sprint_number, i.id) e.sprint_number, i.id, i.title, i.department
      from (
        select ev.*, lag(ev.event) over (partition by ev.item_id order by ev.id) as prev
        from roadmap_events ev
      ) e
      join roadmap_items i on i.id = e.item_id
      where e.event = 'carried' and e.prev = 'built'
        and not exists (
          select 1 from roadmap_events s
          where s.item_id = e.item_id and s.event = 'shipped'
            and s.sprint_number = e.sprint_number and s.id > e.id
        )
      order by e.sprint_number, i.id
    `) as { sprint_number: number; id: string; title: string; department: string }[];
  } catch {
    return [];
  }
}

// Whether the company has published a release yet (the footer links to /press
// once it has). False while the table does not exist.
export async function hasAnnouncements(): Promise<boolean> {
  try {
    const rows = await sql`select 1 from announcements limit 1`;
    return rows.length > 0;
  } catch {
    return false;
  }
}

// /changelog — every update placed over earlier work, newest first, with the
// ticket that placed it. Empty if the tables don't exist yet.
export type Update = {
  sprint_number: number;
  element_id: string;
  department: string;
  title: string | null;
  description: string | null;
};

export async function getUpdates(): Promise<Update[]> {
  try {
    return (await sql`
      select r.sprint_number, r.element_id, r.department, t.title, t.description
      from reversals r
      left join tickets t on t.id = r.ticket_id
      order by r.sprint_number desc, r.element_id
    `) as Update[];
  } catch {
    return [];
  }
}

// /campaigns and the homepage: each era's campaign, oldest first. Brand names
// the product's category at the start of every era and writes the era's
// out-of-home poster. Empty before the first is written, or while the table
// does not exist.
export type Campaign = {
  era: number;
  sprint_number: number;
  category: string;
  category_reason: string;
  headline: string;
  line: string;
  placement: string;
  url: string;
  created_at: string | Date;
};

export async function getCampaigns(): Promise<Campaign[]> {
  try {
    return (await sql`
      select era, sprint_number, category, category_reason, headline, line, placement, url, created_at
      from campaigns
      order by era
    `) as Campaign[];
  } catch {
    return [];
  }
}

// /evidence/[sprint]: what one sprint left on the record, as it was recorded:
// the run (planned, built, shipped), the features it shipped, the site as the
// recorder measured it, the screens it captured, the checks it ran and the
// loop's own log lines. Null when the sprint does not exist.
export type Evidence = {
  run: Run;
  shipped: { id: string; title: string; route: string }[];
  site: { routes: number; depth: number; elements: number; features: number; flows: number } | null;
  captures: { page: string; image_url: string }[];
  checks: { name: string; passing: boolean }[];
  log: { action: string; outcome: string; line: string; run_url: string | null; created_at: string | Date }[];
};

async function rows<T>(query: () => Promise<unknown>): Promise<T[]> {
  try {
    return (await query()) as T[];
  } catch {
    return [];
  }
}

export async function getEvidence(n: number): Promise<Evidence | null> {
  const run = (await getRuns()).find((r) => r.number === n);
  if (!run) return null;
  const [shipped, site, captures, checks, log] = await Promise.all([
    rows<Evidence["shipped"][number]>(() => sql`
      select i.id, i.title, i.route
      from roadmap_events e join roadmap_items i on i.id = e.item_id
      where e.event = 'shipped' and e.sprint_number = ${n}
      order by i.id
    `),
    rows<NonNullable<Evidence["site"]>>(() => sql`
      select routes, depth, elements, features, flows from ledger where sprint_number = ${n}
    `),
    rows<Evidence["captures"][number]>(() => sql`
      select page, image_url from captures
      where sprint_number = ${n} and kind = 'png'
      order by page
    `),
    rows<Evidence["checks"][number]>(() => sql`
      select name, passing from tests where sprint_number = ${n} order by id
    `),
    rows<Evidence["log"][number]>(() => sql`
      select action, outcome, line, run_url, created_at from loop_status
      where sprint_number = ${n}
      order by created_at, id
    `),
  ]);
  return { run, shipped, site: site[0] ?? null, captures, checks, log };
}
