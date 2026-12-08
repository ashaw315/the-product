import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Empty, longDate } from "@/design";
import type { RoadmapItem } from "@/lib/spine";
import { plainText, ticketNumber } from "./plain";
import { shippedIn, shippedSummary } from "./shipped";

// The app: one workspace, the company's own. Its views read the company's
// plans as they stand (the roadmap, the cycles of work, each cycle's issues
// and the releases), so a visitor sees the tool working on real data. Every
// piece is a server component; switching views is a plain link.

export type Cycle = {
  number: number;
  title: string | null;
  department: string | null;
  shipped_at: string | Date | null;
  release_notes: string | null;
};

export type Issue = {
  id: string;
  title: string;
  priority: string | null;
  estimate: string | null;
  kind: string | null;
};

export const VIEWS = [
  { key: "roadmap", label: "Roadmap" },
  { key: "cycles", label: "Cycles" },
  { key: "issues", label: "Issues" },
  { key: "releases", label: "Releases" },
] as const;

export type View = (typeof VIEWS)[number]["key"];

export const TEAMS = ["Essence", "Growth", "Brand"];

/** A view's key from the address, or the roadmap. */
export function viewOf(value: string | undefined): View {
  return VIEWS.some((v) => v.key === value) ? (value as View) : "roadmap";
}

/** The workspace: its sidebar of views and teams, and the view it shows. */
export function Workspace({
  view,
  items,
  sideElement,
  children,
  ...rest
}: {
  view: View;
  items: RoadmapItem[];
  sideElement?: string;
  children: ReactNode;
  "data-element"?: string;
}) {
  return (
    <div className="workspace" {...rest}>
      <aside className="workspace-side" data-element={sideElement}>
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
                <span className="mono">{items.filter((it) => it.department === t).length}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="workspace-main">{children}</div>
    </div>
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

const COLUMNS = [
  { title: "Planned", states: ["planned"] },
  { title: "In progress", states: ["built", "carried"] },
  { title: "Shipped", states: ["shipped"] },
];

/** The roadmap as a board: planned, in progress and shipped. A board in a
 * preview shows the first few items of each column and counts the rest. */
export function Board({ items, limit, ...rest }: { items: RoadmapItem[]; limit?: number; "data-element"?: string }) {
  if (!items.length) {
    return (
      <Empty title="The roadmap is empty" {...rest}>
        The first items arrive with the next cycle&apos;s plan.
      </Empty>
    );
  }
  return (
    <div className="board" {...rest}>
      {COLUMNS.map((col) => {
        const inCol = items.filter((it) => col.states.includes(it.state));
        const shown = limit ? inCol.slice(0, limit) : inCol;
        return (
          <section key={col.title} className="board-col" aria-label={col.title}>
            <header className="board-head">
              <span>{col.title}</span>
              <span className="mono">{inCol.length}</span>
            </header>
            <ul className="board-list">
              {shown.map((it) => (
                <li key={it.id} className="board-card">
                  <p className="board-title">{it.title}</p>
                  <p className="board-meta">
                    <span>{it.department ?? "Company"}</span>
                    <span className="mono">Cycle {it.state_sprint}</span>
                  </p>
                </li>
              ))}
              {inCol.length > shown.length ? (
                <li className="board-more">{inCol.length - shown.length} more</li>
              ) : null}
              {!inCol.length ? <li className="board-none">Nothing here</li> : null}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** Every cycle, newest first: its goal, who led it, and when it shipped. */
export function CycleList({
  cycles,
  items,
  ...rest
}: {
  cycles: Cycle[];
  items: RoadmapItem[];
  "data-element"?: string;
}) {
  if (!cycles.length) {
    return (
      <Empty title="No cycles yet" {...rest}>
        The first cycle is planned on Monday.
      </Empty>
    );
  }
  return (
    <ol className="app-list" {...rest}>
      {cycles.map((c) => {
        const shipped = shippedIn(items, c.number).length;
        return (
          <li key={c.number} className="app-row">
            <span className="app-key mono">Cycle {c.number}</span>
            <span className="app-row-main">
              <Link href={`/app?view=issues&cycle=${c.number}`} className="app-row-title">
                {c.title ?? `Cycle ${c.number}`}
              </Link>
              <span className="app-row-sub">
                {[c.department ? `Led by ${c.department}` : null, shipped ? `${shipped} shipped` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            <span className="app-row-end">
              {c.shipped_at ? (
                <Badge tone="done">{`Shipped ${longDate(c.shipped_at)}`}</Badge>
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

/** One cycle's issues: the cycles to choose from, then each issue in order. */
export function IssueList({
  cycles,
  cycle,
  issues,
  limit,
  tabs = true,
  ...rest
}: {
  cycles: Cycle[];
  cycle: number | null;
  issues: Issue[];
  limit?: number;
  tabs?: boolean;
  "data-element"?: string;
}) {
  const sorted = [...issues].sort((a, b) => ticketNumber(a.id) - ticketNumber(b.id)).slice(0, limit);
  return (
    <div className="issues" {...rest}>
      {tabs && cycles.length ? (
        <nav className="app-tabs" aria-label="Cycles">
          {cycles.map((c) => (
            <Link
              key={c.number}
              href={`/app?view=issues&cycle=${c.number}`}
              aria-current={c.number === cycle ? "page" : undefined}
            >
              Cycle {c.number}
            </Link>
          ))}
        </nav>
      ) : null}
      {!sorted.length ? (
        <Empty title="No issues in this cycle">Issues arrive with the cycle&apos;s plan.</Empty>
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
  cycles,
  items,
  limit,
  ...rest
}: {
  cycles: Cycle[];
  items: RoadmapItem[];
  limit?: number;
  "data-element"?: string;
}) {
  const released = cycles.filter((c) => c.shipped_at).slice(0, limit);
  if (!released.length) {
    return (
      <Empty title="No releases yet" {...rest}>
        The first release ships at the end of the first cycle.
      </Empty>
    );
  }
  return (
    <ol className="releases" {...rest}>
      {released.map((c) => {
        const notes = c.release_notes ? plainText(c.release_notes) : shippedSummary(items, c.number);
        return (
          <li key={c.number} className="release-item">
            <p className="release-date mono">{longDate(c.shipped_at as string | Date)}</p>
            <div>
              <h3 className="release-title">{c.title ?? `Cycle ${c.number}`}</h3>
              <p className="release-notes">{notes ?? "Its notes are written with the next cycle's plan."}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
