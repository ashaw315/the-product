import { getAnnouncements, getCarriedItems } from "@/lib/spine";
import { LINE } from "@/design/eras";
import { Reversal, type Department } from "@/design/marks";
import { Empty, PageHeader, Section } from "@/design/parts";

export const dynamic = "force-dynamic";

type Announcement = {
  sprint_number: number;
  department: string;
  published_on: string;
  headline: string;
  subhead: string;
  body: string[];
  quote: string;
  quote_name: string;
  quote_title: string;
  about: string;
};

async function releases(): Promise<Announcement[]> {
  try {
    return (await getAnnouncements()) as Announcement[];
  } catch {
    return [];
  }
}

type Carried = { sprint_number: number; title: string; department: string };

async function carried(): Promise<Carried[]> {
  try {
    return await getCarriedItems();
  } catch {
    return [];
  }
}

const DEPARTMENTS: Department[] = ["Essence", "Growth", "Brand"];

// A release is written before the sprint is built. When an item it announced
// moves to the next sprint, an update is set over the paragraph, and the
// paragraph itself stays as it was published.
function Moved({ sprint, items }: { sprint: number; items: Carried[] }) {
  if (items.length === 0) return null;
  const titles = items.map((c) => c.title);
  const list = titles.length === 1 ? titles[0] : `${titles.slice(0, -1).join(", ")} and ${titles.at(-1)}`;
  const department = DEPARTMENTS.find((d) => d === items[0].department) ?? "Essence";
  return (
    <div data-element={`press.moved.${sprint}`} className="reversal-snug">
      <Reversal sprint={sprint} department={department}>
        Moved to Sprint {sprint + 1}: {list}.
      </Reversal>
    </div>
  );
}

const dateOf = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

function Release({ a, moved }: { a: Announcement; moved: Carried[] }) {
  const [lede, ...rest] = a.body;
  return (
    <article className="press-release rise">
      <aside className="press-margin">
        <p className="label">press release</p>
        <p className="mono press-date">{dateOf(a.published_on)}</p>
        <p className="label press-desk">for immediate release</p>
        <p className="label">{a.department}</p>
      </aside>

      <div className="press-copy">
        <h1 className="face press-headline">{a.headline}</h1>
        <p className="press-subhead">{a.subhead}</p>

        <div className="press-body">
          <p className="prose">
            <span className="mono press-dateline">{dateOf(a.published_on)}</span> {lede}
          </p>
          {rest.slice(0, 1).map((p, i) => (
            <p className="prose" key={`a${i}`}>
              {p}
            </p>
          ))}
          <Moved sprint={a.sprint_number} items={moved} />
        </div>

        <figure className="block block-blue press-quote">
          <blockquote className="face">{a.quote}</blockquote>
          <figcaption className="mono">
            {a.quote_name}, {a.quote_title}
          </figcaption>
        </figure>

        <div className="press-body">
          {rest.slice(1).map((p, i) => (
            <p className="prose" key={`b${i}`}>
              {p}
            </p>
          ))}
        </div>

        <section className="press-about">
          <p className="label">about the product</p>
          <p className="prose">{a.about}</p>
        </section>

        <p className="face press-line">{LINE}</p>
        <p className="mono press-end" aria-hidden="true">
          ###
        </p>
      </div>
    </article>
  );
}

export default async function Press() {
  const [all, moves] = await Promise.all([releases(), carried()]);

  return (
    <main className="pad press">
      {all.length === 0 ? (
        <>
          <PageHeader eyebrow="Press" title="Company releases." />
          <Section>
            <Empty title="No releases yet">The first release is written with Sprint 1.</Empty>
          </Section>
        </>
      ) : (
        all.map((a) => (
          <Release a={a} key={a.sprint_number} moved={moves.filter((c) => c.sprint_number === a.sprint_number)} />
        ))
      )}
    </main>
  );
}
