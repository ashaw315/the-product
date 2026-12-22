import { Card, Cards, PageHeader, Section } from "@/design";
import { tally } from "@/lib/store";
import { WaitlistJoin } from "../../components/WaitlistJoin";

export const dynamic = "force-dynamic";

// The waiting list. During the beta the product's one project is its own
// product; founders who want it to build theirs join the list. One press, a
// place in line, nothing to fill in: the list is a count, and no one's details
// are asked for or kept.
async function waiting(): Promise<number> {
  try {
    return (await tally("waitlist")).total;
  } catch {
    return 0;
  }
}

export default async function Waitlist() {
  const total = await waiting();
  return (
    <main className="pad">
      <PageHeader
        data-element="waitlist.head"
        eyebrow="Waiting list"
        title="Your product is next."
        lede="During the beta, the product builds one product: its own. Join the waiting list and it takes on yours when a place opens. There is nothing to fill in."
      />
      <Section data-element="waitlist.join">
        <WaitlistJoin data-element="waitlist.place" waiting={total} />
      </Section>
      <Section data-element="waitlist.questions" title="Questions">
        <Cards>
          <Card title="What happens when my place opens?">
            The product takes on your product the way it takes on its own: it researches, plans, builds and ships every week, and writes down every decision.
          </Card>
          <Card title="Why is there nothing to fill in?">
            The beta keeps no accounts and no details. Your place is a number in line, and places open in order.
          </Card>
          <Card title="How will I know?">
            Each place that opens is announced on the changelog, with the release that opens it.
          </Card>
        </Cards>
      </Section>
    </main>
  );
}
