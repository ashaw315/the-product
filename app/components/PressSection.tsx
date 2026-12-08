import Link from "next/link";
import { PressCounter } from "./PressCounter";

// The press section on the homepage: one sentence on what the single action
// does, the count from the feature store, and the one main button. It sits
// square to the grid, flush to the headline's column, with room around it.
export function PressSection({ total }: { total: number }) {
  return (
    <section
      id="press"
      data-element="home.press"
      aria-labelledby="home-press-heading"
      style={{ margin: 0, padding: "calc(var(--space) * 2) 0", borderRadius: 0, color: "var(--era-ink)" }}
    >
      <h2 id="home-press-heading" className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
        Press to count
      </h2>
      <p className="label" style={{ margin: "0.5rem 0 0", color: "var(--era-ink)" }}>
        Each press adds one to the count of presses, and nothing else is kept.
      </p>
      <PressCounter initial={total} />
      <p style={{ margin: "1rem 0 0" }}>
        <Link href="/guide" style={{ color: "var(--era-ink)" }}>
          What this does
        </Link>
      </p>
    </section>
  );
}
