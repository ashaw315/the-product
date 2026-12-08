import Link from "next/link";
import { Reveal, Scene } from "@/design";
import { BackToStart } from "../components/BackToStart";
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
          {/* The tickets in planned order, each with its size beside its title. */}
          <section data-element="features.tickets" aria-labelledby="features-tickets-heading" style={{ margin: "var(--space) 0 0" }}>
            <h2 id="features-tickets-heading" className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
              Tickets
            </h2>
            <ol
              style={{ listStyle: "none", padding: 0, margin: "0.75rem 0 0", display: "grid", rowGap: "calc(var(--space) * 0.5)" }}
            >
              {PLAN.map((t) => (
                <li
                  key={t.id}
                  data-element={`features.ticket.${t.id}`}
                  style={{ display: "flex", gap: "1rem", alignItems: "baseline", color: "var(--era-ink)" }}
                >
                  <span>{t.title}</span>
                  <span data-estimate={t.estimate} style={{ color: "var(--era-ink)" }}>
                    {t.estimate}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>
      </Scene>
      <BackToStart page="features" />
    </main>
  );
}
