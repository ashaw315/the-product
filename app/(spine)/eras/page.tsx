import type { Metadata } from "next";
import { ERAS, FAMILY_VAR, contrast, eraForSprint, isDesigned, markColor, type Era } from "@/design/eras";
import { getCurrentSprint, getCustomers, getRoleModels, type Customer, type RoleModel } from "@/lib/spine";

// A record page: live and recorded every sprint, kept off the nav and out of search.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export const dynamic = "force-dynamic";

const CASE: Record<Era["case"], React.CSSProperties["textTransform"]> = {
  lower: "lowercase",
  upper: "uppercase",
  title: "capitalize",
  sentence: "none",
};

// Each era as a solid tile of its own fill (its second color where the ink
// reads on it, else its ground), with no outline: the tile's edge is its fill.
function Specimen({ era }: { era: Era }) {
  const p = era.palette;
  const fill = contrast(p.ink, p.second) >= 4.5 ? p.second : p.ground;
  const edge = `color-mix(in srgb, ${p.ink} 16%, ${fill})`;
  return (
    <figure
      style={{
        margin: 0,
        background: fill,
        color: p.ink,
        borderRadius: era.radius === "0" ? 0 : era.radius,
        padding: "2rem 2rem 1.5rem",
        display: "grid",
        gap: "1.25rem",
      }}
    >
      <p className="mono" style={{ fontSize: "0.72rem", letterSpacing: "0.04em", color: markColor(era, fill) }}>
        era {era.n} · sprints {era.sprints[0]}–{era.sprints[1]}
      </p>
      <h2
        style={{
          fontFamily: FAMILY_VAR[era.family],
          fontStretch: `${era.width}%`,
          fontWeight: era.weight,
          textTransform: CASE[era.case],
          letterSpacing: era.tracking,
          textAlign: era.align,
          fontSize: "clamp(2rem, 5vw, 3.6rem)",
          lineHeight: 1,
          margin: 0,
        }}
      >
        {era.name}
      </h2>
      <p style={{ fontFamily: FAMILY_VAR[era.family], fontStretch: `${era.width}%`, fontSize: "1.1rem", textAlign: era.align, margin: 0 }}>
        {era.line}
      </p>
      <div style={{ display: "flex", gap: "0.5rem" }} aria-label="palette">
        {[p.ground, p.ink, p.accent, p.second].map((c, i) => (
          <span
            key={i}
            title={c}
            style={{ width: "2.5rem", height: "2.5rem", background: c, border: `1px solid ${edge}`, borderRadius: era.radius === "0" ? 0 : era.radius }}
          />
        ))}
      </div>
      <figcaption className="mono" style={{ fontSize: "0.72rem", color: p.ink }}>
        {era.face} · {era.weight} · {era.case} · {era.align} · {era.rule} · {era.density} · {era.ornament}
        {era.n > 1 ? (isDesigned(era.n) ? " · designed on arrival" : " · as drafted") : ""}
      </figcaption>
    </figure>
  );
}

// Who the company learned from in an era: the departments' choice, the mission
// it gave them and the practices they took, with the three nominations.
function RoleModelNote({ model }: { model: RoleModel }) {
  return (
    <div className="metric" style={{ display: "grid", gap: "0.9rem", padding: "1.75rem 2rem" }}>
      <p className="label">
        role model · chosen in sprint {model.sprint_number} · nominated by {model.nominated_by}
      </p>
      <p className="heading" style={{ fontSize: "1.6rem", margin: 0 }}>
        {model.name}
      </p>
      <p style={{ fontSize: "1.05rem", margin: 0 }}>{model.mission}</p>
      <ol style={{ margin: 0, paddingLeft: "1.2rem", display: "grid", gap: "0.35rem", fontSize: "0.9rem", color: "var(--ink-30)" }}>
        {model.practices.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
      <p className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-30)", margin: 0 }}>
        nominations: {model.nominations.map((n) => `${n.department}, ${n.name}`).join(" · ")}
      </p>
    </div>
  );
}

// Who the product was built for in an era: the segment, the person who stands
// for it, their work and their problem.
const DIRECTION: Record<string, string> = {
  founding: "founding customer",
  widen: "widened by growth",
  reframe: "reframed by brand",
  return: "returned by essence",
};

function CustomerNote({ customer }: { customer: Customer }) {
  return (
    <div className="metric" style={{ display: "grid", gap: "0.6rem", padding: "1.5rem 2rem" }}>
      <p className="label">
        built for · set in sprint {customer.sprint_number} · {DIRECTION[customer.direction] ?? customer.set_by.toLowerCase()}
      </p>
      <p className="heading" style={{ fontSize: "1.3rem", margin: 0 }}>
        {customer.segment}
      </p>
      <p style={{ fontSize: "0.95rem", margin: 0 }}>
        {customer.role} {customer.problem}
      </p>
    </div>
  );
}

export default async function Eras() {
  const [sprint, roleModels, customers] = await Promise.all([getCurrentSprint(), getRoleModels(), getCustomers()]);
  const current = eraForSprint(Math.max(sprint, 1)).n;
  const arrived = ERAS.filter((e) => e.n <= current);

  return (
    <main className="pad">
      <h1 className="heading rise">eras</h1>
      <p className="label rise" style={{ marginTop: "0.75rem" }}>
        the product&apos;s identity, one era every four sprints
      </p>
      <div className="rise" style={{ marginTop: "2.5rem", display: "grid", gap: "2rem" }}>
        {arrived
          .slice()
          .reverse()
          .map((era) => {
            const model = roleModels.find((r) => r.era === era.n);
            const customer = customers.find((c) => c.era === era.n);
            return (
              <div key={era.n} style={{ display: "grid", gap: "1rem" }}>
                <Specimen era={era} />
                {model ? <RoleModelNote model={model} /> : null}
                {customer ? <CustomerNote customer={customer} /> : null}
              </div>
            );
          })}
      </div>
    </main>
  );
}
