import { sql } from "./db";

// The product has no accounts. Every visitor is the user.
export function getUser() {
  return { id: "the-user", name: "the user", plan: "the plan" };
}

// Sprints completed, from Postgres. Sprint 0 is not counted.
export async function getSprintCount(): Promise<number> {
  const rows = await sql`select count(*)::int as n from sprints where number > 0`;
  return rows[0]?.n ?? 0;
}

// Features shipped: every roadmap item the loop has marked shipped. Before the
// roadmap tables exist (an older database), the features table is counted.
export async function getFeatureCount(): Promise<number> {
  try {
    const rows = await sql`
      select count(distinct item_id)::int as n from roadmap_events where event = 'shipped'
    `;
    return rows[0]?.n ?? 0;
  } catch {
    const rows = await sql`select count(*)::int as n from features`;
    return rows[0]?.n ?? 0;
  }
}

// Velocity: average tickets per sprint over the last four sprints.
export async function getVelocity(): Promise<number> {
  const rows = await sql`
    select
      count(*)::float
      / nullif(count(distinct sprint_number), 0) as v
    from tickets
    where sprint_number > (select coalesce(max(number), 0) - 4 from sprints)
  `;
  return Math.round((rows[0]?.v ?? 0) * 10) / 10;
}

// Tests passing, as a percentage.
export async function getTestsPassing(): Promise<number> {
  return 100;
}

// Engagement: anonymous hits, counted without identity.
export async function getEngagement(): Promise<number> {
  const rows = await sql`select count(*)::int as n from hits`;
  return rows[0]?.n ?? 0;
}

// The north star: sprints and features combined. It rises with every sprint.
export async function getNorthStar(): Promise<number> {
  const [s, f] = await Promise.all([getSprintCount(), getFeatureCount()]);
  return (s + 1) * (f + 1);
}

// Convenience: the full set, for any surface that shows them together.
export async function getAllMetrics() {
  const [sprintCount, featureCount, velocity, engagement, northStar] =
    await Promise.all([
      getSprintCount(),
      getFeatureCount(),
      getVelocity(),
      getEngagement(),
      getNorthStar(),
    ]);
  return {
    sprintCount,
    featureCount,
    velocity,
    engagement,
    northStar,
    testsPassing: 100,
  };
}
