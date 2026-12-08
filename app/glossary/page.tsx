import { PageHeader, Section } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { ClearVote } from "../components/ClearVote";
import { NewPagesNav } from "../components/NewPagesNav";
import { readTally } from "../components/read-store";
import { TERMS } from "../components/terms";

export const dynamic = "force-dynamic";

// The glossary: every stamp, status word and sprint term in plain words. Each
// term is linked from the plain key on the homepage, and each has an anchor
// the key can point to.
export default async function Glossary() {
  const clear = await readTally("glossary-clear");

  return (
    <main className="pad" data-element="glossary.page">
      <NewPagesNav current="/glossary" page="glossary" />
      <PageHeader
        eyebrow="Glossary"
        title="Every word, in plain words."
        lede="The words the product uses for its status and its work, each defined once."
      />
      <Section>
        <dl data-element="glossary.terms" className="key-terms">
          {TERMS.map((t) => (
            <div key={t.slug} data-element={`glossary.term.${t.slug}`}>
              <dt id={t.slug}>{t.term}</dt>
              <dd>{t.plain}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section>
        <ClearVote
          collection="glossary-clear"
          question="Were these definitions clear?"
          initial={clear}
          element="glossary.vote"
        />
      </Section>
      <BackToStart page="glossary" />
    </main>
  );
}
