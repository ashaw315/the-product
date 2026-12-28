import { Deprecated, More, PageHeader, Reversal, eraForSprint } from "@/design";
import { ProjectHead, ReleaseList, RunView, SprintList, TaskList, ViewHead, Workspace, audienceOf, viewOf } from "../components/Workspace";
import { readCustomer, readTasks, readWorkspace } from "../components/workspace-data";
import styles from "./rebalance.module.css";

export const dynamic = "force-dynamic";

// Brand's update over the workspace sidebar, in the product's own words.
const SIDE_UPDATE =
  "The product is an autonomous product team. This is its workspace: This week, Sprints, Tasks and Releases show the work it does for a founder, every week, with every decision explained.";

type Params = { view?: string; sprint?: string };

// The app: the product at work on its flagship project, its own product, open
// to everyone during the beta. It opens on the project (who it is built for
// this era and where its work stands), then the view. The view and the sprint
// come from the address, so every view has its own link.
export default async function App({ searchParams }: { searchParams?: Promise<Params> }) {
  const params = (await searchParams) ?? {};
  const view = viewOf(params.view);
  const [{ items, runs, teams }, customer] = await Promise.all([readWorkspace(), readCustomer()]);
  const latest = runs[0] ?? null;
  const asked = Number(params.sprint);
  const sprint = runs.some((r) => r.number === asked) ? asked : (latest?.number ?? null);
  const tasks = view === "tasks" || view === "week" ? await readTasks(view === "week" ? (latest?.number ?? null) : sprint) : [];
  const shipped = runs.filter((r) => r.shipped_at).length;

  return (
    <main className={`pad app-page ${styles.app}`}>
      <PageHeader
        data-element="app.head"
        className="app-head"
        eyebrow="Open beta"
        title="The product"
        lede="The product team for founders building alone, at work, live. Free during beta, with nothing to sign up for."
      >
        <More href="/app/start">Start here</More>
      </PageHeader>
      <ProjectHead data-element="app.project" runs={runs} segment={customer?.segment ?? null} />
      <Workspace
        data-element="app.workspace"
        sideElement="app.side"
        sideUpdate={
          <>
            <div data-element="app.side.update">
              <Reversal sprint={3} department="Brand">
                <p className="lede">{SIDE_UPDATE}</p>
              </Reversal>
            </div>
            <div data-element="app.side.original-mark">
              <Deprecated era={eraForSprint(3)} sprint={3} />
            </div>
          </>
        }
        view={view}
        items={items}
        teams={teams}
      >
        {view === "week" ? (
          <>
            <ViewHead
              title={latest ? `Sprint ${latest.number}` : "This week"}
              meta={latest?.title ?? undefined}
            />
            <RunView
              data-element="app.week"
              run={latest}
              items={items}
              first={`The first run starts on Sunday evening. It researches what ${audienceOf(customer?.segment)} need, then plans the first sprint of the product for them.`}
            />
            {tasks.length ? (
              <>
                <ViewHead title="This sprint's tasks" />
                <TaskList runs={runs} sprint={latest?.number ?? null} tasks={tasks} tabs={false} />
              </>
            ) : null}
          </>
        ) : null}
        {view === "sprints" ? (
          <>
            <ViewHead title="Sprints" meta="One sprint a week, newest first. Open one to see its tasks." />
            <SprintList data-element="app.sprints" runs={runs} items={items} />
          </>
        ) : null}
        {view === "tasks" ? (
          <>
            <ViewHead title="Tasks" meta={sprint ? `Sprint ${sprint}` : undefined} />
            <TaskList data-element="app.tasks" runs={runs} sprint={sprint} tasks={tasks} />
          </>
        ) : null}
        {view === "releases" ? (
          <>
            <ViewHead title="Releases" meta={`${shipped} shipped`} />
            <ReleaseList data-element="app.releases" runs={runs} items={items} />
          </>
        ) : null}
      </Workspace>
    </main>
  );
}
