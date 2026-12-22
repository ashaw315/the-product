import Link from "next/link";
import { Empty, PageHeader } from "@/design";
import { getResearch } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// The user's words, week by week: each sprint's research, quoted exactly as it
// was recorded, the newest at the top in the largest type. The plan answers to
// these words, so each one links to the sprint's decisions.
type Research = { number: number; user_research: string | null };

export default async function Words() {
  const rows = (await safe(() => getResearch(), [] as Research[]))
    .filter((r): r is Research & { user_research: string } => Boolean(r.user_research))
    .slice()
    .sort((a, b) => b.number - a.number);

  return (
    <main className="pad app-page" data-element="words.page">
      <PageHeader data-element="words.head" eyebrow="The user's words" title="What the users said, week by week" />
      {rows.length ? (
        <div data-element="words.list">
          {rows.map((r, i) => (
            <section key={r.number} className="section" data-element={`words.sprint-${r.number}`}>
              <p className="label">
                Sprint {r.number} · <Link href="/app/decisions">The decisions it made</Link>
              </p>
              <blockquote className={i === 0 ? "declarative" : "heading"}>{r.user_research}</blockquote>
            </section>
          ))}
        </div>
      ) : (
        <Empty data-element="words.list" title="No words on the record yet." />
      )}
    </main>
  );
}
