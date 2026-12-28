import { PageHeader } from "@/design";
import { getRuns } from "@/lib/spine";
import { tally } from "@/lib/store";
import { BuildFirst } from "../../components/BuildFirst";
import { safe, ticketsOf } from "../../components/record";
import styles from "../rebalance.module.css";

export const dynamic = "force-dynamic";

// Choose what to build first: the planned tasks of the latest sprint, each with
// its size and priority from the record, and a choose button that counts a vote.
export default async function BuildFirstPage() {
  const runs = await safe(() => getRuns(), []);
  const latest = runs.slice().sort((a, b) => b.number - a.number)[0] ?? null;
  const [tasks, initial] = await Promise.all([
    latest ? ticketsOf(latest.number) : Promise.resolve([]),
    safe(() => tally("build-first"), { total: 0, choices: {} }),
  ]);

  return (
    <main className={`pad app-page ${styles.buildFirst}`} data-element="build-first.page">
      <PageHeader
        data-element="build-first.head"
        eyebrow="Tasks"
        title="Choose what to build first"
        lede={latest ? `The planned tasks of Sprint ${latest.number}, with their size and priority.` : undefined}
      />
      <BuildFirst tasks={tasks} initial={initial} />
    </main>
  );
}
