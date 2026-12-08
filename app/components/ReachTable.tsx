import { Figure, Figures } from "@/design";
import { getAllMetrics } from "@/lib/product-metrics";
import { STAMPS } from "./stamps";

// The number of sprints the product plans to ship, one a week from Sprint 1
// to Sprint 53. A stamp's reach through the plan is the share of these sprints
// it has reached.
export const PLANNED_SPRINTS = 53;

// The reach of each stamp as a whole percentage. The values come from the
// metrics the product already records: tests passing for the built work, the
// rest for the work still in progress, and the sprints shipped for updates.
// Every update deprecates the work it replaces, so the two stamps reach as far
// as each other.
export async function ReachTable() {
  let m = { testsPassing: 0, sprintCount: 0 };
  try {
    m = await getAllMetrics();
  } catch {
    // The figures still render, at zero, when the database can't be reached.
  }
  const update = (m.sprintCount / PLANNED_SPRINTS) * 100;
  const reach: Record<string, number> = {
    built: m.testsPassing,
    "still-building": 100 - m.testsPassing,
    deprecated: update,
    update,
  };
  const percent = (slug: string) => `${Math.round(Math.min(100, Math.max(0, reach[slug] ?? 0)))}%`;

  return (
    <Figures data-element="stamps.reach">
      {STAMPS.map((s) => (
        <Figure key={s.slug} data-element={`stamps.reach.${s.slug}`} value={percent(s.slug)} label={s.name} />
      ))}
    </Figures>
  );
}
