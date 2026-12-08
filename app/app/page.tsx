import { PageHeader } from "@/design";
import {
  Board,
  CycleList,
  IssueList,
  ReleaseList,
  ViewHead,
  Workspace,
  viewOf,
} from "../components/Workspace";
import { readIssues, readWorkspace } from "../components/workspace-data";

export const dynamic = "force-dynamic";

type Params = { view?: string; cycle?: string };

// The app: the company's own workspace, open to everyone during the beta. The
// view and the cycle come from the address, so every view has its own link.
export default async function App({ searchParams }: { searchParams?: Promise<Params> }) {
  const params = (await searchParams) ?? {};
  const view = viewOf(params.view);
  const { items, cycles } = await readWorkspace();
  const asked = Number(params.cycle);
  const cycle = cycles.some((c) => c.number === asked) ? asked : (cycles[0]?.number ?? null);
  const issues = view === "issues" ? await readIssues(cycle) : [];
  const shipped = cycles.filter((c) => c.shipped_at).length;

  return (
    <main className="pad app-page">
      <PageHeader
        data-element="app.head"
        className="app-head"
        eyebrow="Open beta"
        title="The product"
        lede="Our own workspace, live: we plan the product in the product. Free during beta, with nothing to sign up for."
      />
      <Workspace data-element="app.workspace" sideElement="app.side" view={view} items={items}>
        {view === "roadmap" ? (
          <>
            <ViewHead title="Roadmap" meta={`${items.length} items across three teams`} />
            <Board data-element="app.roadmap" items={items} />
          </>
        ) : null}
        {view === "cycles" ? (
          <>
            <ViewHead title="Cycles" meta="One-week cycles, newest first. Open a cycle to see its issues." />
            <CycleList data-element="app.cycles" cycles={cycles} items={items} />
          </>
        ) : null}
        {view === "issues" ? (
          <>
            <ViewHead title="Issues" meta={cycle ? `Cycle ${cycle}` : undefined} />
            <IssueList data-element="app.issues" cycles={cycles} cycle={cycle} issues={issues} />
          </>
        ) : null}
        {view === "releases" ? (
          <>
            <ViewHead title="Releases" meta={`${shipped} shipped`} />
            <ReleaseList data-element="app.releases" cycles={cycles} items={items} />
          </>
        ) : null}
      </Workspace>
    </main>
  );
}
