import Link from "next/link";
import { Card, Cards, PageHeader, Section } from "@/design";

export const dynamic = "force-dynamic";

// Pricing. The product is in open beta and free; the page says so plainly and
// promises nothing it does not have.
export default function Pricing() {
  return (
    <main className="pad">
      <PageHeader
        data-element="pricing.head"
        eyebrow="Pricing"
        title="Free during beta."
        lede="Every part of the product is free while it is in beta. There is nothing to sign up for and no card to enter."
      />
      <Section data-element="pricing.plans" aria-label="Plans">
        <Cards>
          <Card
            data-element="pricing.plan.beta"
            eyebrow="Open beta"
            title="Free"
            foot={
              <Link href="/app" className="button">
                Open the app
              </Link>
            }
          >
            The product at work, with this week&apos;s run, its sprints, tasks and releases, and every new view as it ships. No account needed.
          </Card>
        </Cards>
      </Section>
      <Section data-element="pricing.questions" title="Questions">
        <Cards>
          <Card title="Who is it for?">
            Founders building a company on their own, who need software built and kept up and have no team to build it.
            The product is the team they do not have to hire.
          </Card>
          <Card title="What does the beta include?">
            Everything that has shipped so far. New views and features arrive every week, and the changelog lists each
            one.
          </Card>
          <Card title="Will it always be free?">
            The beta is free. If that ever changes, it will be announced on the changelog first, and nothing will be
            charged without your agreement.
          </Card>
          <Card title="Do I need an account?">
            No. The beta has no accounts, so there is nothing to create and nothing to delete.
          </Card>
          <Card title="Can it build my product?">
            During the beta it builds one product: its own. <Link href="/waitlist">Join the waiting list</Link> and it
            takes on yours when a place opens.
          </Card>
        </Cards>
      </Section>
    </main>
  );
}
