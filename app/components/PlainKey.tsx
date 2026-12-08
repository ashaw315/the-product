import Link from "next/link";
import { TERMS } from "./terms";

// The plain key: each stamp and status word defined in one plain sentence. The
// words sit in one shared column, and each links to its entry in the glossary.
export function PlainKey() {
  return (
    <section data-element="home.key" aria-labelledby="home-key-heading" className="key">
      <div className="section-head">
        <h2 id="home-key-heading" className="heading">
          What these words mean
        </h2>
      </div>
      <dl data-element="home.key.terms" className="key-terms">
        {TERMS.map((t) => (
          <div key={t.slug} data-element={`home.key.${t.slug}`}>
            <dt>
              <Link href={`/glossary#${t.slug}`}>{t.term}</Link>
            </dt>
            <dd>{t.plain}</dd>
          </div>
        ))}
      </dl>
      <p className="key-foot">
        <Link href="/stamps" className="more">
          See every stamp
        </Link>
      </p>
    </section>
  );
}
