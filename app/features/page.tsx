import Link from "next/link";
import { Reveal, Scene } from "@/design";
import { NewPagesNav } from "../components/NewPagesNav";
import { PLAN } from "../components/plan";

// The features page: every feature in this sprint's plan with its title, its
// route and its priority, and the tickets with their size, in planned order.
export default function Features() {
  return (
    <main className="pad" data-element="features.page">
      <NewPagesNav current="/features" page="features" />
      <Scene>
        <Reveal>
          <h1 className="heading" style={{ margin: 0, color: "var(--era-ink)" }}>
            Features
          </h1>
          <ul
            data-element="features.list"
            style={{ listStyle: "none", padding: 0, margin: "var(--space) 0 0", display: "grid", rowGap: "calc(var(--space) * 0.75)" }}
          >
            {PLAN.map((f) => (
              <li
                key={f.id}
                data-element={`features.feature.${f.id}`}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr) max-content",
                  columnGap: "1.5rem",
                  alignItems: "baseline",
                  margin: 0,
                  color: "var(--era-ink)",
                }}
              >
                <span>{f.title}</span>
                <Link href={f.route} style={{ color: "var(--era-ink)" }}>
                  {f.route}
                </Link>
                <span className="label">{f.priority}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </Scene>
    </main>
  );
}
