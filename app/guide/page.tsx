import Link from "next/link";
import { Reveal, Scene } from "@/design";
import { readTally } from "../components/read-store";

export const dynamic = "force-dynamic";

// The guide to the press. It is reached only from the press section on the
// homepage and returns there. The three sentences are set small and light so
// the explanation reads at a glance, in the current era's ink on its ground.
export default async function Guide() {
  const press = await readTally("press-count");

  return (
    <main className="pad" data-element="guide.page">
      <Scene>
        <Reveal>
          <div
            data-element="guide.body"
            className="label"
            style={{ maxWidth: "36rem", color: "var(--era-ink)" }}
          >
            <p style={{ margin: 0 }}>
              The product is a public web application that shows its own usage and its own construction.
            </p>
            <p style={{ margin: "0.75rem 0 0" }}>
              Pressing the button on the homepage adds one to the count, and nothing else is recorded.
            </p>
            <p style={{ margin: "0.75rem 0 0" }}>
              {`The count is every press so far, and it now stands at ${press.total}.`}
            </p>
          </div>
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
