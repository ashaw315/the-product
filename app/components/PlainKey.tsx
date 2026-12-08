import Link from "next/link";
import { TERMS } from "./terms";

// The plain key: each stamp and status word defined in one plain sentence. The
// words sit in one shared column, and each links to its entry in the glossary.
export function PlainKey() {
  return (
    <section
      data-element="home.key"
      aria-labelledby="home-key-heading"
      style={{ margin: 0, padding: "calc(var(--space) * 1.5) 0", borderRadius: 0, color: "var(--era-ink)" }}
    >
      <h2 id="home-key-heading" className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
        What these words mean
      </h2>
      <dl
        data-element="home.key.terms"
        style={{
          display: "grid",
          gridTemplateColumns: "max-content 1fr",
          columnGap: "1.5rem",
          rowGap: "calc(var(--space) * 1.25)",
          margin: "1rem 0 0",
        }}
      >
        {TERMS.map((t) => (
          <div key={t.slug} data-element={`home.key.${t.slug}`} style={{ display: "contents" }}>
            <dt style={{ margin: 0 }}>
              <Link href={`/glossary#${t.slug}`} style={{ color: "var(--era-ink)" }}>
                {t.term}
              </Link>
            </dt>
            <dd style={{ margin: 0 }}>{t.plain}</dd>
          </div>
        ))}
      </dl>
      <p style={{ margin: "1.25rem 0 0" }}>
        <Link href="/stamps" style={{ color: "var(--era-ink)" }}>
          See every stamp
        </Link>
      </p>
    </section>
  );
}
