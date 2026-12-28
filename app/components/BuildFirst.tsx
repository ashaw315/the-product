"use client";

import { useState } from "react";
import { Row, Rows, Empty } from "@/design";
import declared from "@/app/collections.json";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";
import type { Ticket } from "./record";

// Choose what to build first: a vote on each planned task, counted in the
// build-first collection by the task's id. A task can be voted for only when
// the collection declares it, so the votes match the choices on the record.

export const BUILD_FIRST_CHOICES: string[] =
  (declared as { collections: Record<string, { choices?: string[] }> }).collections["build-first"]?.choices ?? [];

/** The tasks a visitor can vote for: planned tasks whose id the collection declares. */
export function votableTasks(tasks: Ticket[]): Ticket[] {
  return tasks.filter((t) => BUILD_FIRST_CHOICES.includes(t.id));
}

/** The task with the most votes, or null when no task has any. */
export function leaderOf(tasks: Ticket[], totals: Tally): { task: Ticket; votes: number } | null {
  let best: { task: Ticket; votes: number } | null = null;
  for (const task of tasks) {
    const votes = totals.choices?.[task.id] ?? 0;
    if (votes > 0 && (!best || votes > best.votes)) best = { task, votes };
  }
  return best;
}

/** Counts one vote for a task, and gives back the new totals. */
export function voteFor(id: string, sendFn: typeof send = send): Promise<Tally> {
  return sendFn("build-first", { choice: id });
}

export function BuildFirst({ tasks, initial }: { tasks: Ticket[]; initial: Tally }) {
  const [totals, setTotals] = useState<Tally>(initial);
  const [failed, setFailed] = useState(false);
  const votable = votableTasks(tasks);
  const leader = leaderOf(votable, totals);

  async function choose(id: string) {
    setFailed(false);
    try {
      setTotals(await voteFor(id));
    } catch {
      setFailed(true);
    }
  }

  if (!votable.length) return <Empty data-element="build-first.empty" title="No planned task can be voted for yet." />;

  return (
    <div data-element="build-first.tasks">
      {leader ? (
        <p className="heading" data-element="build-first.leader">
          {`${leader.task.title}: ${leader.votes} ${leader.votes === 1 ? "vote" : "votes"}`}
        </p>
      ) : null}
      <Rows>
        {votable.map((t, i) => {
          const votes = totals.choices?.[t.id] ?? 0;
          const isLeader = leader?.task.id === t.id;
          return (
            <Row
              key={t.id}
              data-element={`build-first.task-${t.id}`}
              meta={t.priority ?? undefined}
              title={isLeader ? <span className="heading">{t.title}</span> : t.title}
              aside={
                <>
                  <span className="mono">{t.estimate ?? ""}</span>
                  <span className="mono">{`${votes}`}</span>
                  <button
                    type="button"
                    className="button"
                    data-action={i === 0 ? "main" : undefined}
                    onClick={() => choose(t.id)}
                  >
                    Choose
                  </button>
                </>
              }
            />
          );
        })}
      </Rows>
      {failed ? (
        <p className="lede" role="alert">
          That vote did not count. Try again.
        </p>
      ) : null}
    </div>
  );
}
