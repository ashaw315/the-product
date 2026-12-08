import Link from "next/link";
import { PageHeader, Row, Rows, Section } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { NewPagesNav } from "../components/NewPagesNav";
import { READING_ORDER } from "../components/reading-order";

// The reading order: the pages a new visitor should read, in order, each with
// one plain sentence and a link on to the page that follows it.
export default function ReadingOrder() {
  return (
    <main className="pad" data-element="reading-order.page">
      <NewPagesNav current="/reading-order" page="reading-order" />
      <PageHeader
        eyebrow="Reading order"
        title="Where to begin."
        lede="Seven pages, in the order that makes the product clearest."
      />
      <Section>
        <Rows data-element="reading-order.list">
          {READING_ORDER.map((p, i) => {
            const next = READING_ORDER[i + 1];
            return (
              <Row
                key={p.href}
                data-element={`reading-order.${i + 1}`}
                meta={`Step ${i + 1}`}
                title={p.label}
                href={p.href}
                aside={
                  <Link data-element={`reading-order.${i + 1}.next`} href={next ? next.href : "/"} className="more">
                    {next ? `Next: ${next.label}` : "Back to the start"}
                  </Link>
                }
              >
                {p.sentence}
              </Row>
            );
          })}
        </Rows>
      </Section>
      <BackToStart page="reading-order" />
    </main>
  );
}
