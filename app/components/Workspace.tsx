import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Empty, longDate, shortDate } from "@/design";
import type { RoadmapItem, Run } from "@/lib/spine";
import { plainNotes, ticketNumber } from "./plain";
import { builtIn, shippedIn, shippedSummary } from "./shipped";

// The app: the product at work, live. Its views read the product's own runs
// (this week's run stage by stage, every sprint, each sprint's tasks and the
// releases), so a visitor watches the product doing real work. Every piece is
// a server component; switching views is a plain link.

export type Task = {
  id: string;
  title: string;
  priority: string | null;
  estimate: string | null;
  kind: string | null;
};

export const VIEWS = [
  { key: "week", label: "This week" },
  { key: "sprints", label: "Sprints" },
  { key: "tasks", label: "Tasks" },
  { key: "releases", label: "Releases" },
] as const;

export type View = (typeof VIEWS)[number]["key"];

export const TEAMS = ["Essence", "Growth", "Brand"];

/** A view's key from the address, or this week. */
export function viewOf(value: string | undefined): View {
  return VIEWS.some((v) => v.key === value) ? (value as View) : "week";
}

/** The workspace: its sidebar of views and teams, and the view it shows. */
export function Workspace({
  view,
  items,
  teams,
  sideElement,
  sideUpdate,
  children,
  ...rest
}: {
  view: View;
  items: RoadmapItem[];
  // People on each team. Without it, each team shows the features it planned.
  teams?: Record<string, number>;
  sideElement?: string;
  // An update placed over the sidebar, above the sidebar as it was: a reversal and its deprecation mark.
  sideUpdate?: ReactNode;
  children: ReactNode;
  "data-element"?: string;
}) {
  return (
    <div className="workspace" {...rest}>
      <aside className="workspace-side" data-element={sideElement}>
        {sideUpdate}
        <p className="workspace-name">
          <i aria-hidden="true">P</i>
          The product
        </p>
        <nav className="workspace-views" aria-label="Views">
          {VIEWS.map((v) => (
            <Link key={v.key} href={`/app?view=${v.key}`} aria-current={v.key === view ? "page" : undefined}>
              {v.label}
            </Link>
          ))}
        </nav>
        <div className="workspace-teams">
          <p className="workspace-label">Teams</p>
          <ul>
            {TEAMS.map((t) => (
              <li key={t}>
                <span>{t}</span>
                <span className="mono">{teams ? teams[t] ?? 0 : items.filter((it) => it.department === t).length}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="workspace-main">{children}</div>
    </div>
  );
}

/** Who a customer segment is, in a sentence: "solo founders". */
export function audienceOf(segment: string | null | undefined): string {
  const s = segment?.trim();
  if (!s) return "founders building alone";
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

/** The project the workspace is open on: the product itself, who it is built
 * for this era, and where its work stands. */
export function ProjectHead({
  runs,
  segment,
  ...rest
}: {
  runs: Run[];
  segment: string | null;
  "data-element"?: string;
}) {
  const latest = runs[0] ?? null;
  const shipped = runs.filter((r) => r.shipped_at).length;
  const facts: [string, string][] = [
    ["Built for", segment ?? "Founders building alone"],
    ["Now", latest ? `Sprint ${latest.number}, ${latest.shipped_at ? "shipped" : "in progress"}` : "Sprint 1 starts Sunday evening"],
    ["Releases", shipped ? (shipped === 1 ? "1 shipped" : `${shipped} shipped`) : "None yet"],
  ];
  return (
    <section className="project" aria-label="Project" {...rest}>
      <div className="project-head">
        <p className="eyebrow">Project</p>
        <h2 className="project-title">The product</h2>
        <p className="project-lede">
          Our flagship project is our own product. The team builds it the way it builds everything: researched, planned,
          built and shipped every week, with every decision written down.
        </p>
      </div>
      <dl className="project-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** The head of a view: its name and one line about what it holds. */
export function ViewHead({ title, meta }: { title: string; meta?: ReactNode }) {
  return (
    <div className="view-head">
      <h2 className="view-title">{title}</h2>
      {meta ? <p className="view-meta">{meta}</p> : null}
    </div>
  );
}

type Stage = { name: string; done: boolean; at: string | Date | null; did: string; doing: string };

/** The four stages of one sprint's run, each with what the product did or is doing. */
export function stagesOf(run: Run, items: RoadmapItem[]): Stage[] {
  const built = builtIn(items, run.number).length;
  const tasks = run.tasks === 1 ? "1 task" : `${run.tasks} tasks`;
  return [
    {
      name: "Research",
      done: run.researched,
      at: run.planned_at,
      did: "Read what its users said and what they used.",
      doing: "Reading what its users said and what they used.",
    },
    {
      name: "Plan",
      done: run.tasks > 0,
      at: run.planned_at,
      did: `Planned ${tasks}${run.department ? `, led by ${run.department}` : ""}.`,
      doing: "Choosing the week's goal and writing its tasks.",
    },
    {
      name: "Build",
      done: Boolean(run.built_at),
      at: run.built_at,
      did: built ? `Built ${built === 1 ? "1 feature" : `${built} features`} and checked every page.` : "Built the week's tasks and checked every page.",
      doing: "Building the week's tasks and checking every page.",
    },
    {
      name: "Ship",
      done: Boolean(run.shipped_at),
      at: run.shipped_at,
      did: `Released ${run.title ? `\u201c${run.title}\u201d` : "the week's work"}.`,
      doing: "Releases once every page passes.",
    },
  ];
}

/** One sprint's run, stage by stage: done, under way now, or next. */
export function RunView({
  run,
  items,
  first,
  ...rest
}: {
  run: Run | null;
  items: RoadmapItem[];
  /** What the first run will do, shown before there is one. */
  first?: ReactNode;
  "data-element"?: string;
}) {
  if (!run) {
    return (
      <Empty title="No run yet" {...rest}>
        {first ?? "The first run starts on Sunday evening."}
      </Empty>
    );
  }
  const stages = stagesOf(run, items);
  const now = stages.findIndex((st) => !st.done);
  return (
    <ol className="app-list run" {...rest}>
      {stages.map((st, i) => (
        <li key={st.name} className="app-row">
          <span className="app-key mono">{st.done && st.at ? (
            <time dateTime={new Date(st.at).toISOString()} title={longDate(st.at)}>
              {shortDate(st.at)}
            </time>
          ) : (
            `Step ${i + 1}`
          )}</span>
          <span className="app-row-main">
            <span className="app-row-title">{st.name}</span>
            <span className="app-row-sub">{st.done ? st.did : st.doing}</span>
          </span>
          <span className="app-row-end">
            {st.done ? (
              <Badge tone="done">Done</Badge>
            ) : i === now ? (
              <Badge tone="live">Now</Badge>
            ) : (
              <Badge tone="quiet">Next</Badge>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Every sprint, newest first: its goal, who led it, and when it shipped. */
export function SprintList({
  runs,
  items,
  ...rest
}: {
  runs: Run[];
  items: RoadmapItem[];
  "data-element"?: string;
}) {
  if (!runs.length) {
    return (
      <Empty title="No sprints yet" {...rest}>
        The first sprint is planned on Sunday evening.
      </Empty>
    );
  }
  return (
    <ol className="app-list" {...rest}>
      {runs.map((r) => {
        const shipped = shippedIn(items, r.number).length;
        return (
          <li key={r.number} className="app-row">
            <span className="app-key mono">Sprint {r.number}</span>
            <span className="app-row-main">
              <Link href={`/app?view=tasks&sprint=${r.number}`} className="app-row-title">
                {r.title ?? `Sprint ${r.number}`}
              </Link>
              <span className="app-row-sub">
                {[
                  r.department ? `Led by ${r.department}` : null,
                  r.tasks ? (r.tasks === 1 ? "1 task" : `${r.tasks} tasks`) : null,
                  shipped ? `${shipped === 1 ? "1 feature" : `${shipped} features`} shipped` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <span className="app-row-end">
              {r.shipped_at ? (
                <Badge tone="done">{`Shipped ${longDate(r.shipped_at)}`}</Badge>
              ) : (
                <Badge tone="live">In progress</Badge>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const PRIORITY: Record<string, string> = { P0: "Urgent", P1: "High", P2: "Normal" };
const SIZE: Record<string, string> = { S: "Small", M: "Medium", L: "Large" };

/** One sprint's tasks: the sprints to choose from, then each task in order. */
export function TaskList({
  runs,
  sprint,
  tasks,
  limit,
  tabs = true,
  ...rest
}: {
  runs: Run[];
  sprint: number | null;
  tasks: Task[];
  limit?: number;
  tabs?: boolean;
  "data-element"?: string;
}) {
  const sorted = [...tasks].sort((a, b) => ticketNumber(a.id) - ticketNumber(b.id)).slice(0, limit);
  return (
    <div className="tasks" {...rest}>
      {tabs && runs.length ? (
        <nav className="app-tabs" aria-label="Sprints">
          {runs.map((r) => (
            <Link
              key={r.number}
              href={`/app?view=tasks&sprint=${r.number}`}
              aria-current={r.number === sprint ? "page" : undefined}
            >
              Sprint {r.number}
            </Link>
          ))}
        </nav>
      ) : null}
      {!sorted.length ? (
        <Empty title="No tasks in this sprint">Tasks arrive with the sprint&apos;s plan.</Empty>
      ) : (
        <ol className="app-list">
          {sorted.map((t) => (
            <li key={t.id} className="app-row">
              <span className="app-key mono">{t.id}</span>
              <span className="app-row-main">
                <span className="app-row-title">{t.title}</span>
                <span className="app-row-sub">
                  {[t.kind === "update" ? "Update" : "Feature", t.estimate ? SIZE[t.estimate] ?? t.estimate : null]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="app-row-end">
                <Badge tone={t.priority === "P0" ? "warn" : "quiet"}>
                  {t.priority ? PRIORITY[t.priority] ?? t.priority : "Normal"}
                </Badge>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Every release, newest first, with its notes. */
export function ReleaseList({
  runs,
  items,
  limit,
  ...rest
}: {
  runs: Run[];
  items: RoadmapItem[];
  limit?: number;
  "data-element"?: string;
}) {
  const released = runs.filter((r) => r.shipped_at).slice(0, limit);
  if (!released.length) {
    return (
      <Empty title="No releases yet" {...rest}>
        The first release ships at the end of the first sprint.
      </Empty>
    );
  }
  return (
    <ol className="releases" {...rest}>
      {released.map((r) => {
        const notes = r.release_notes ? plainNotes(r.release_notes) : shippedSummary(items, r.number);
        return (
          <li key={r.number} className="release-item">
            <p className="release-date mono">{longDate(r.shipped_at as string | Date)}</p>
            <div>
              <h3 className="release-title">{r.title ?? `Sprint ${r.number}`}</h3>
              <p className="release-notes">{notes ?? "Its notes are written with the next sprint's plan."}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
