import Link from "next/link";
import { PageHeader, Section } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { ClearVote } from "../components/ClearVote";
import { NewPagesNav } from "../components/NewPagesNav";
import { readTally } from "../components/read-store";

export const dynamic = "force-dynamic";

// The first visit page: three sentences for a new visitor, one idea each, and
// the next step: the pages in the order that makes the product clearest.
export default async function FirstVisit() {
  const clear = await readTally("first-visit-clear");

  return (
    <main className="pad" data-element="first-visit.page">
      <NewPagesNav current="/first-visit" page="first-visit" />
      <PageHeader eyebrow="First visit" title="New here? Start with this." />
      <Section>
        <div data-element="first-visit.body" className="prose">
          <p>The product is a public web application that shows its own usage and its own construction.</p>
          <p>It is for anyone who wants to see how a product is built, one sprint at a time.</p>
          <p>No login or account is needed, and every visitor is counted as the user.</p>
        </div>
      </Section>
      <Section data-element="first-visit.next" title="Where to go next" lede="The reading order takes you through the product one page at a time.">
        <div className="actions">
          <Link href="/reading-order" className="button">
            Read in order
          </Link>
          <Link href="/glossary" className="button button-quiet">
            Open the glossary
          </Link>
        </div>
      </Section>
      <Section>
        <ClearVote
          collection="first-visit-clear"
          question="Was this page clear?"
          initial={clear}
          element="first-visit.vote"
        />
      </Section>
      <BackToStart page="first-visit" />
    </main>
  );
}
