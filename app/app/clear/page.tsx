import { PageHeader } from "@/design";
import { tally } from "@/lib/store";
import { ClearPages } from "../../components/ClearPages";
import { safe } from "../../components/record";
import styles from "../rebalance.module.css";

export const dynamic = "force-dynamic";

// Was this clear? One yes or no for each recorded page, with the tally of each
// answer beside it. Where a first-time visitor is lost shows in the No counts.
export default async function Clear() {
  const initial = await safe(() => tally("clear"), { total: 0, choices: {} });

  return (
    <main className={`pad app-page ${styles.clear}`} data-element="clear.page">
      <PageHeader
        data-element="clear.head"
        eyebrow="Was this clear"
        title="Was this page clear to you?"
        lede="Answer yes or no on each page. Only the answer is counted, and nothing about you is kept."
      />
      <ClearPages initial={initial} />
    </main>
  );
}
