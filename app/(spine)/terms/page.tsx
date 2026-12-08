import { PageHeader, Row, Rows, Section } from "@/design";

export const dynamic = "force-dynamic";

// The terms of use for the open beta, kept short and true.
export default function Terms() {
  return (
    <main className="pad">
      <PageHeader
        data-element="terms.head"
        eyebrow="Terms"
        title="Terms of use."
        lede="The product is in open beta. Using it is free, and these are the few things worth knowing."
      />
      <Section data-element="terms.list" aria-label="Terms">
        <Rows>
          <Row meta="The beta" title="Free, and still changing">
            The product changes every week. Views and features can be added, changed or retired at any release, and the
            changelog records each change.
          </Row>
          <Row meta="Availability" title="As it is">
            The beta is offered as it is, without a promise that it will always be available or free of mistakes.
          </Row>
          <Row meta="Your data" title="Nothing to give">
            The beta has no accounts and keeps no personal data. The privacy page has the details.
          </Row>
          <Row meta="Changes" title="Announced first">
            If these terms change, the new terms are published here and noted on the changelog.
          </Row>
        </Rows>
      </Section>
    </main>
  );
}
