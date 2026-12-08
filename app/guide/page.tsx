import Link from "next/link";
import { PageHeader, Section } from "@/design";
import { NewPagesNav } from "../components/NewPagesNav";
import { readTally } from "../components/read-store";

export const dynamic = "force-dynamic";

// The guide to the press: what the press is, what it records, and the count so
// far. It is reached from the press section on the homepage and returns there,
// with three steps set as the product's buttons, each named for where it goes:
// the press first and solid, the other two quiet.
export default async function Guide() {
  const press = await readTally("press-count");

  return (
    <main className="pad" data-element="guide.page">
      <NewPagesNav current="/guide" page="guide" />
      <PageHeader
        eyebrow="Guide"
        title="How the press works."
        lede="One button on the homepage, one count, and nothing else recorded."
      />
      <Section>
        <div data-element="guide.body" className="prose">
          <p>The product is a public web application that shows its own usage and its own construction.</p>
          <p>Pressing the button on the homepage adds one to the count, and nothing else is recorded.</p>
          <p id="count">{`The count is every press so far, and it now stands at ${press.total}.`}</p>
        </div>
        <ol data-element="guide.path" className="actions">
          <li data-element="guide.path.1">
            <Link href="/#press" className="button">
              Go to the press
            </Link>
          </li>
          <li data-element="guide.path.2">
            <Link href="#count" className="button button-quiet">
              What the count means
            </Link>
          </li>
          <li data-element="guide.path.3">
            <Link href="/reading-order" className="button button-quiet">
              Where to read next
            </Link>
          </li>
        </ol>
      </Section>
      <p data-element="guide.back" className="back">
        <Link href="/" className="more">
          Back to the product
        </Link>
      </p>
    </main>
  );
}
