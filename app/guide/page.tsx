import Link from "next/link";
import { Reveal, Scene } from "@/design";
import { readTally } from "../components/read-store";

export const dynamic = "force-dynamic";

// A step of the reading path: a solid cobalt button with the ground color on
// it, one word.
const chip = {
  display: "inline-block",
  background: "var(--era-accent)",
  color: "var(--era-ground)",
  padding: "0.4rem 0.9rem",
  borderRadius: 0,
  textDecoration: "none",
} as const;

// A quiet step: the same light tint as the nav strip, with its text in cobalt,
// so it reads as a secondary action beside the solid Press step.
const quiet = {
  ...chip,
  background: "var(--era-second)",
  color: "var(--era-accent)",
} as const;

// The guide to the press. It is reached only from the press section on the
// homepage and returns there. The three sentences are set at the page's body
// scale in the current era's ink on its ground, with room above the buttons.
export default async function Guide() {
  const press = await readTally("press-count");

  return (
    <main className="pad" data-element="guide.page">
      <Scene>
        <Reveal>
          <div
            data-element="guide.body"
            style={{ maxWidth: "36rem", color: "var(--era-ink)" }}
          >
            <p style={{ margin: 0 }}>
              The product is a public web application that shows its own usage and its own construction.
            </p>
            <p style={{ margin: "0.75rem 0 0" }}>
              Pressing the button on the homepage adds one to the count, and nothing else is recorded.
            </p>
            <p id="count" style={{ margin: "0.75rem 0 0" }}>
              {`The count is every press so far, and it now stands at ${press.total}.`}
            </p>
          </div>
          {/* The reading path: three steps, each a solid chip that links on to
              the next. The first returns to the press section on the homepage. */}
          <ol
            data-element="guide.path"
            style={{ listStyle: "none", padding: 0, margin: "calc(var(--space) * 2) 0 0", display: "flex", flexWrap: "wrap", gap: "0.75rem" }}
          >
            <li data-element="guide.path.1" style={{ margin: 0 }}>
              <Link href="/#press" style={chip}>
                Press
              </Link>
            </li>
            <li data-element="guide.path.2" style={{ margin: 0 }}>
              <Link href="#count" style={quiet}>
                Explain
              </Link>
            </li>
            <li data-element="guide.path.3" style={{ margin: 0 }}>
              <Link href="/" style={quiet}>
                Home
              </Link>
            </li>
          </ol>
          <p data-element="guide.back" style={{ margin: "1.5rem 0 0" }}>
            <Link href="/" style={{ color: "var(--era-ink)" }}>
              Back to the product
            </Link>
          </p>
        </Reveal>
      </Scene>
    </main>
  );
}
