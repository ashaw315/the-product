import { Card, Cards, PageHeader, Section } from "@/design";
import { PARTNERS } from "@/lib/partners";

// The platforms the product is built and run on, each with what it does in
// the product's weekly run.
export default function Partners() {
  const names = PARTNERS.map((p) => p.name);
  const list = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

  return (
    <main className="pad">
      <PageHeader
        data-element="partners.head"
        eyebrow="Partners"
        title={`Works with ${list}.`}
        lede="The product is built, run and recorded on these platforms, every week."
      />
      <Section>
        <Cards data-element="partners.list">
          {PARTNERS.map((p) => (
            <Card key={p.name} eyebrow={p.role} title={p.name}>
              <p>{p.does}</p>
            </Card>
          ))}
        </Cards>
      </Section>
    </main>
  );
}
