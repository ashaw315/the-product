import { PageHeader, Row, Rows, Section } from "@/design";

export const dynamic = "force-dynamic";

// The privacy policy, kept short and true: the beta has no accounts and keeps
// no personal data.
export default function Privacy() {
  return (
    <main className="pad">
      <PageHeader
        data-element="privacy.head"
        eyebrow="Privacy"
        title="We keep nothing about you."
        lede="The beta has no accounts, so the product never asks who you are. This page says exactly what it does keep."
      />
      <Section data-element="privacy.terms" aria-label="What the product keeps">
        <Rows>
          <Row meta="Accounts" title="None">
            There is nothing to sign up for, and no name, email address or password is ever asked for or stored.
          </Row>
          <Row meta="Page views" title="Counted without identity">
            Each page view adds one to a count for that page. No cookie, address or device detail is kept with it.
          </Row>
          <Row meta="Actions" title="Counted without identity">
            Where a feature counts an action or a choice, it keeps the total and nothing about who made it.
          </Row>
          <Row meta="Other services" title="None">
            The product sends nothing about your visit to advertisers or analytics services.
          </Row>
          <Row meta="Hosting" title="Vercel">
            The site runs on Vercel, which handles each request the way any web host does, under its own privacy policy.
          </Row>
        </Rows>
      </Section>
    </main>
  );
}
