import { Reveal, Scene } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { ClearVote } from "../components/ClearVote";
import { NewPagesNav } from "../components/NewPagesNav";
import { readTally } from "../components/read-store";
import { TERMS } from "../components/terms";

export const dynamic = "force-dynamic";

// The glossary: every stamp, status word and sprint term in plain words. Each
// term is linked from the plain key on the homepage, and each has an anchor
// the key can point to. Entries sit in one column, with room between them.
export default async function Glossary() {
  const clear = await readTally("glossary-clear");

  return (
    <main className="pad" data-element="glossary.page">
      <NewPagesNav current="/glossary" page="glossary" />
      <Scene>
        <Reveal>
          <h1 className="heading" style={{ margin: 0, color: "var(--era-ink)" }}>
            Glossary
          </h1>
          <dl
            data-element="glossary.terms"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr)",
              rowGap: "calc(var(--space) * 1.25)",
              margin: "var(--space) 0 0",
              maxWidth: "40rem",
            }}
          >
            {TERMS.map((t) => (
              <div key={t.slug} data-element={`glossary.term.${t.slug}`} style={{ margin: 0 }}>
                <dt id={t.slug} className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
                  {t.term}
                </dt>
                <dd style={{ margin: "0.25rem 0 0", color: "var(--era-ink)" }}>{t.plain}</dd>
              </div>
            ))}
          </dl>
          <div style={{ marginTop: "var(--space)", maxWidth: "40rem" }}>
            <ClearVote
              collection="glossary-clear"
              question="Were these definitions clear?"
              initial={clear}
              element="glossary.vote"
            />
          </div>
        </Reveal>
      </Scene>
      <BackToStart page="glossary" />
    </main>
  );
}
