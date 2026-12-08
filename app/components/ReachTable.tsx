import { getAllMetrics } from "@/lib/product-metrics";
import { STAMPS } from "./stamps";

// The number of sprints the product plans to ship. A stamp's reach through the
// plan is the share of these sprints it has reached.
const PLANNED_SPRINTS = 52;

// The reach of each stamp as a whole percentage. The values come from the
// metrics the product already records: tests passing for the built work, the
// rest for the work still in progress, and the sprints shipped for updates.
// A stamp with no recorded measure reads zero.
export async function ReachTable() {
  let m = { testsPassing: 0, sprintCount: 0 };
  try {
    m = await getAllMetrics();
  } catch {
    // The table still renders with zeros when the database can't be reached.
  }
  const reach: Record<string, number> = {
    built: m.testsPassing,
    "still-building": 100 - m.testsPassing,
    deprecated: 0,
    update: (m.sprintCount / PLANNED_SPRINTS) * 100,
  };

  return (
    <table
      data-element="stamps.reach"
      style={{ width: "100%", borderCollapse: "collapse", margin: "var(--space) 0 0", color: "var(--era-ink)" }}
    >
      <thead>
        <tr>
          <th scope="col" className="label" style={{ textAlign: "left", padding: "0 1.5rem 0.5rem 0", color: "var(--era-ink)" }}>
            Stamp
          </th>
          <th scope="col" className="label" style={{ textAlign: "left", padding: "0 0 0.5rem", color: "var(--era-ink)" }}>
            Reach
          </th>
        </tr>
      </thead>
      <tbody>
        {STAMPS.map((s) => (
          <tr key={s.slug} data-element={`stamps.reach.${s.slug}`}>
            <td style={{ textAlign: "left", padding: "0.5rem 1.5rem 0.5rem 0", color: "var(--era-ink)" }}>{s.name}</td>
            <td style={{ textAlign: "left", padding: "0.5rem 0", color: "var(--era-ink)" }}>
              {`${Math.round(Math.min(100, Math.max(0, reach[s.slug] ?? 0)))}%`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
