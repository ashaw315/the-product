import Link from "next/link";
import { PressCounter } from "./PressCounter";

// The press section on the homepage: one sentence on what the single action
// does, the count from the feature store, and the one main button, on one
// solid panel square to the grid.
export function PressSection({ total }: { total: number }) {
  return (
    <section id="press" data-element="home.press" aria-labelledby="home-press-heading" className="panel press-panel">
      <div className="section-head">
        <h2 id="home-press-heading" className="heading">
          Press to count
        </h2>
        <p className="lede">Each press adds one to the count of presses, and nothing else is kept.</p>
      </div>
      <PressCounter initial={total} />
      <p className="press-foot">
        <Link href="/guide" className="more">
          What this does
        </Link>
      </p>
    </section>
  );
}
