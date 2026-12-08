import { Reveal, Scene } from "@/design";
import { NewPagesNav } from "../components/NewPagesNav";
import { TERMS } from "../components/terms";

// The glossary: every stamp, status word and sprint term in plain words. Each
// term is linked from the plain key on the homepage, and each has an anchor
// the key can point to. Entries sit in one column, with room between them.
export default function Glossary() {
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
        </Reveal>
      </Scene>
    </main>
  );
}
