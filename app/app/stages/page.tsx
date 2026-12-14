import { Badge, Card, Cards, PageHeader } from "@/design";
import { getRoadmapItems, getRuns, type RoadmapItem, type Run } from "@/lib/spine";
import { stagesOf } from "../../components/Workspace";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// The four stages of a sprint, one line each, with the stage where the current
// sprint stands marked in words.
const LINES: Record<string, string> = {
  Research: "Reads what the users said and what they used.",
  Plan: "Chooses the week's goal and writes every task with its size.",
  Build: "Builds the week's tasks and checks every page.",
  Ship: "Releases once every page passes, with its notes.",
};

export default async function Stages() {
  const [runs, items] = await Promise.all([
    safe(() => getRuns(), [] as Run[]),
    safe(() => getRoadmapItems(), [] as RoadmapItem[]),
  ]);
  const run = runs[0] ?? null;
  const stages = run ? stagesOf(run, items) : [];
  const now = run ? stages.findIndex((s) => !s.done) : 0;
  const current = now === -1 ? stages.length - 1 : now;

  return (
    <main className="pad app-page" data-element="stages.page">
      <PageHeader data-element="stages.head" eyebrow="Stages" title="Research, plan, build, ship" />
      <Cards data-element="stages.row">
        {["Research", "Plan", "Build", "Ship"].map((name, i) => {
          const done = run ? Boolean(stages[i]?.done) : false;
          const here = i === current;
          return (
            <Card
              key={name}
              data-element={`stages.${name.toLowerCase()}`}
              eyebrow={`Stage ${i + 1}`}
              title={name}
              foot={here ? <Badge tone="live">Now</Badge> : done ? <Badge tone="done">Done</Badge> : <Badge>Next</Badge>}
            >
              {LINES[name]}
            </Card>
          );
        })}
      </Cards>
    </main>
  );
}
