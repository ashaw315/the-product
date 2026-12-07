import Link from "next/link";
import { tally } from "@/lib/store";
import { Reveal, Scene } from "@/design";

export const dynamic = "force-dynamic";

// The press count, from the press-count collection. If the store can't be
// reached the page still reads, with zero presses.
async function pressTotal(): Promise<number> {
  try {
    return (await tally("press-count")).total;
  } catch {
    return 0;
  }
}

// The guide to the press: three sentences and a way back. It is reached only
// from the press section on the homepage. All of its type is one size, the body
// size of this page, with no bold weight and no accent color.
const TEXT = {
  margin: 0,
  fontSize: "1.125rem",
  fontWeight: 400,
  lineHeight: 1.5,
  color: "var(--era-ink)",
} as const;

export default async function Guide() {
  const presses = await pressTotal();

  return (
    <main
      className="pad"
      style={{ display: "flex", flexDirection: "column", gap: "calc(var(--space) * 1.5)", maxWidth: "60ch", paddingTop: "calc(var(--space) * 3)" }}
    >
      <Scene>
        <Reveal>
          <article
            data-element="guide.body"
            style={{ display: "flex", flexDirection: "column", gap: "calc(var(--space) * 1)" }}
          >
            <h1 data-element="guide.headline" style={TEXT}>
              About the press
            </h1>
            <p data-element="guide.what" style={TEXT}>
              The product is a web application, built in public one sprint at a time.
            </p>
            <p data-element="guide.action" style={TEXT}>
              Each press adds one to a shared count, so the product shows how many people have pressed it.
            </p>
            <p data-element="guide.count" style={TEXT}>
              The count is the number of presses so far, and it stands at {presses.toLocaleString("en-US")}.
            </p>
          </article>
        </Reveal>
      </Scene>
      <Link data-element="guide.back" href="/" style={TEXT}>
        Back to the product
      </Link>
    </main>
  );
}
