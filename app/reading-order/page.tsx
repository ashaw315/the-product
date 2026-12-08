import Link from "next/link";
import { Reveal, Scene } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { NewPagesNav } from "../components/NewPagesNav";
import { READING_ORDER } from "../components/reading-order";

// The reading order: the pages a new visitor should read, in order, each with
// one plain sentence. The list is set in one column, with room between entries.
export default function ReadingOrder() {
  return (
    <main className="pad" data-element="reading-order.page">
      <NewPagesNav current="/reading-order" page="reading-order" />
      <Scene>
        <Reveal>
          <h1 className="heading" style={{ margin: 0, color: "var(--era-ink)" }}>
            Reading order
          </h1>
          <ol
            data-element="reading-order.list"
            style={{ margin: "var(--space) 0 0", padding: 0, listStyle: "none", maxWidth: "40rem" }}
          >
            {READING_ORDER.map((p, i) => (
              <li key={p.href} data-element={`reading-order.${i + 1}`} style={{ margin: "0 0 calc(var(--space) * 1.25)" }}>
                <p className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
                  {p.label}
                </p>
                <p style={{ margin: "0.25rem 0 0", color: "var(--era-ink)" }}>{p.sentence}</p>
                <p style={{ margin: "0.5rem 0 0" }}>
                  {READING_ORDER[i + 1] ? (
                    <Link data-element={`reading-order.${i + 1}.next`} href={READING_ORDER[i + 1].href} style={{ color: "var(--era-ink)" }}>
                      Next
                    </Link>
                  ) : (
                    <Link data-element={`reading-order.${i + 1}.next`} href="/" style={{ color: "var(--era-ink)" }}>
                      Back to the start
                    </Link>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </Reveal>
      </Scene>
      <BackToStart page="reading-order" />
    </main>
  );
}
