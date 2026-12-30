import { Empty, More, PageHeader, Row, Rows } from "@/design";
import { getResearch } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// The user's words, week by week: each sprint's recorded quote, exactly as it
// was written, newest first. The newest is set large; each links to the
// sprint's decisions. Only the users' words are shown, never a panel member's.

type Research = { number: number; user_research: string };

export default async function Words() {
  const entries = (await safe(() => getResearch() as Promise<Research[]>, [] as Research[]))
    .slice()
    .sort((a, b) => b.number - a.number);
  const [first, ...older] = entries;

  return (
    <main className="pad app-page" data-element="words.page">
      <PageHeader
        data-element="words.head"
        eyebrow="The user's words"
        title="What the users said, sprint by sprint"
        lede="The plan answers to these words. Each one is quoted as it was recorded."
      />
      {first ? (
        <div className="plane" data-element="words.latest">
          <p className="label">{`Sprint ${first.number}`}</p>
          <p className="hero">{first.user_research}</p>
          <More href={`/app/decisions#sprint-${first.number}`}>{`The decisions of Sprint ${first.number}`}</More>
        </div>
      ) : (
        <Empty data-element="words.empty" title="No user has been quoted yet." />
      )}
      {older.length ? (
        <Rows data-element="words.older">
          {older.map((e) => (
            <Row
              key={e.number}
              data-element={`words.sprint-${e.number}`}
              meta={`Sprint ${e.number}`}
              title={e.user_research}
              href={`/app/decisions#sprint-${e.number}`}
            />
          ))}
        </Rows>
      ) : null}
    </main>
  );
}
