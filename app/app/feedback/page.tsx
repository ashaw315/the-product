import { PageHeader } from "@/design";
import { tally } from "@/lib/store";
import { ChoicePress } from "../../components/ChoicePress";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// How it is going: one press chooses how clear the product is. The choices and
// the collection they count in are declared together, so the totals match.
const CHOICES = ["Clear", "Unclear", "Too plain"];

export default async function Feedback() {
  const initial = await safe(() => tally("feedback-clarity"), { total: 0, choices: {} });

  return (
    <main className="pad app-page" data-element="feedback.page">
      <PageHeader
        data-element="feedback.head"
        eyebrow="How it is going"
        title="Is the product clear?"
        lede="Press one. It is counted with every other press, and nothing about you is kept."
      />
      <ChoicePress data-element="feedback.press" collection="feedback-clarity" choices={CHOICES} initial={initial} spaced />
    </main>
  );
}
