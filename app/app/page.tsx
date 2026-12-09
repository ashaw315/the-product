import { PageHeader } from "@/design";
import { ReleaseList, RunView, SprintList, TaskList, ViewHead, Workspace, viewOf } from "../components/Workspace";
import { readTasks, readWorkspace } from "../components/workspace-data";

export const dynamic = "force-dynamic";

type Params = { view?: string; sprint?: string };

// The app: the product at work on its first project, its own product, open to
// everyone during the beta. The view and the sprint come from the address, so
// every view has its own link.
export default async function App({ searchParams }: { searchParams?: Promise<Params> }) {
  const params = (await searchParams) ?? {};
  const view = viewOf(params.view);
  const { items, runs } = await readWorkspace();
  const latest = runs[0] ?? null;
  const asked = Number(params.sprint);
  const sprint = runs.some((r) => r.number === asked) ? asked : (latest?.number ?? null);
  const tasks = view === "tasks" || view === "week" ? await readTasks(view === "week" ? (latest?.number ?? null) : sprint) : [];
  const shipped = runs.filter((r) => r.shipped_at).length;

  return (
    <main className="pad app-page">
      <PageHeader
        data-element="app.head"
        className="app-head"
        eyebrow="Open beta"
        title="The product"
        lede="The product team for founders building alone, at work, live. Its first project is its own product. Free during beta, with nothing to sign up for."
      />
      <Workspace data-element="app.workspace" sideElement="app.side" view={view} items={items}>
        {view === "week" ? (
          <>
            <ViewHead
              title={latest ? `Sprint ${latest.number}` : "This week"}
              meta={latest?.title ?? undefined}
            />
            <RunView data-element="app.week" run={latest} items={items} />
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
