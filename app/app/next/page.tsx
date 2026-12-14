import { PageHeader } from "@/design";
import { tally } from "@/lib/store";
import { ChoicePress } from "../../components/ChoicePress";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// What should come next: a visitor picks one of four fixed directions for the
// product, and the page shows how many have chosen each. The choices and the
// collection they count in are declared together, so the counts match.
const DIRECTIONS = ["Listen to more users", "Ship faster", "Explain every decision", "Reach more founders"];

export default async function Next() {
  const initial = await safe(() => tally("product-direction"), { total: 0, choices: {} });

  return (
    <main className="pad app-page" data-element="next.page">
      <PageHeader
        data-element="next.head"
        eyebrow="What comes next"
        title="Where should the product go next?"
        lede="Pick one direction. Each pick is counted, and the counts show where the vote stands."
      />
      <ChoicePress data-element="next.directions" collection="product-direction" choices={DIRECTIONS} initial={initial} />
    </main>
  );
}
