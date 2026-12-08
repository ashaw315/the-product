import { sql } from "./db";

// /changelog — every shipped sprint, newest first. A sprint's release notes are
// written by the next sprint's plan and stored on that next row, so they are
// read from number + 1 and stay empty until that plan lands.
export async function getReleaseNotes() {
  return sql`
    select s.number, s.prd->>'title' as title, s.shipped_at, n.release_notes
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

// /org — the gallery of PMs of record. The current sprint's PM is active.
// Earlier PMs are listed as former.
export async function getPMs() {
  return sql`
    with latest as (select coalesce(max(number), 0) as n from sprints)
    select
      pm_name as name,
      min(pm_title) as first_title,
      (array_agg(pm_title order by number desc))[1] as latest_title,
      min(pm_bio) as bio,
      min(number) as first_sprint,
      max(number) as last_sprint,
      case
        when max(number) = (select n from latest) then 'active'
        else 'former'
      end as status
    from sprints
    where number > 0 and pm_name is not null
    group by pm_name
    order by max(number) desc
  `;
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
    select id, title, description, acceptance_criteria, priority, estimate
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
  { sprint_number: number; title: string; department: string }[]
> {
  try {
    return (await sql`
      select distinct on (e.sprint_number, i.id) e.sprint_number, i.title, i.department
      from roadmap_events e
      join roadmap_items i on i.id = e.item_id
      where e.event = 'carried'
      order by e.sprint_number, i.id
    `) as { sprint_number: number; title: string; department: string }[];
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
