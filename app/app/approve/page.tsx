import { Empty, PageHeader } from "@/design";
import { getReleaseNotes } from "@/lib/spine";
import { tally } from "@/lib/store";
import { ApproveRelease } from "../../components/ApproveRelease";
import { safe } from "../../components/record";
import styles from "../rebalance.module.css";

export const dynamic = "force-dynamic";

// Approve the release: the latest release's notes, read from the record in
// full, and one Approve press beneath them. The approval count is the stored one.
export default async function Approve() {
  const releases = await safe(
    () => getReleaseNotes() as Promise<{ number: number; title: string | null; release_notes: string | null }[]>,
    [] as { number: number; title: string | null; release_notes: string | null }[],
  );
  const latest = releases[0] ?? null;
  const initial = await safe(() => tally("release-approval"), { total: 0 });

  return (
    <main className={`pad app-page ${styles.approve}`} data-element="approve.page">
      <PageHeader
        data-element="approve.head"
        eyebrow="Approve"
        title={latest ? `Approve release ${latest.number}` : "The first release is coming."}
      />
      {latest ? (
        <>
          <div data-element="approve.notes">
            <p className="lede">{latest.release_notes ?? "The notes for this release are not written yet."}</p>
          </div>
          <ApproveRelease initial={initial} />
        </>
      ) : (
        <Empty data-element="approve.empty" title="There is no release to approve yet." />
      )}
    </main>
  );
}
