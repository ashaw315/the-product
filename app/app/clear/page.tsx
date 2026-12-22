import { PageHeader } from "@/design";
import { tally } from "@/lib/store";
import { CLEAR_PAGES, ClearCheck } from "../../components/ClearCheck";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Was this clear: a yes or no on each page, counted by page and answer. The
// tally for each page sits on the page's card, so the places a first-time
// visitor is lost can be seen in one place.
export default async function Clear() {
  const initial = await safe(() => tally("clear"), { total: 0, choices: {} });

  return (
    <main className="pad app-page" data-element="clear.page">
      <PageHeader
        data-element="clear.head"
        eyebrow="Was this clear"
        title="Was each page clear?"
        lede="Press Yes or No on any page. It is counted with the others, and nothing about you is kept."
      />
      <ClearCheck data-element="clear.pages" pages={CLEAR_PAGES} initial={initial} />
    </main>
  );
}
