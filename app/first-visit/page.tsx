import { PageHeader, Section } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { ClearVote } from "../components/ClearVote";
import { NewPagesNav } from "../components/NewPagesNav";
import { readTally } from "../components/read-store";

export const dynamic = "force-dynamic";

// The first visit page: three sentences for a new visitor, one idea each.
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
