import { Reveal, Scene } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { NewPagesNav } from "../components/NewPagesNav";
import { ReachTable } from "../components/ReachTable";
import { STAMPS } from "../components/stamps";

// The stamps legend: each stamp the product wears, its name, what it means and
// the page it appears on. Each entry sits on one fixed row, in three columns,
// with the reach of each stamp in a table beneath.
export default async function Stamps() {
  return (
    <main className="pad" data-element="stamps.page">
      <NewPagesNav current="/stamps" page="stamps" />
      <Scene>
        <Reveal>
          <h1 className="heading" style={{ margin: 0, color: "var(--era-ink)" }}>
            Stamps
          </h1>
          <dl
            data-element="stamps.legend"
            style={{
              display: "grid",
              gridTemplateColumns: "max-content minmax(0, 1fr) minmax(0, 1fr)",
              columnGap: "1.5rem",
              rowGap: "calc(var(--space) * 1.25)",
              margin: "var(--space) 0 0",
            }}
          >
            {STAMPS.map((s) => (
              <div key={s.slug} data-element={`stamps.legend.${s.slug}`} style={{ display: "contents" }}>
                <dt className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
                  {s.name}
                </dt>
                <dd style={{ margin: 0, color: "var(--era-ink)" }}>{s.meaning}</dd>
                <dd style={{ margin: 0, color: "var(--era-ink)" }}>{s.page}</dd>
              </div>
            ))}
          </dl>
          {await ReachTable()}
        </Reveal>
      </Scene>
      <BackToStart page="stamps" />
    </main>
  );
}
