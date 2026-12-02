import { getAnnouncements } from "@/lib/spine";
import { LINE } from "@/design/eras";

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

const dateOf = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

function Release({ a }: { a: Announcement }) {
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
  const all = await releases();

  return (
    <main className="pad press">
      {all.length === 0 ? (
        <>
          <h1 className="heading rise">press</h1>
          <p className="prose" style={{ marginTop: "2rem", color: "var(--ink-30)" }}>
            no releases yet.
          </p>
        </>
      ) : (
        all.map((a) => <Release a={a} key={a.sprint_number} />)
      )}
    </main>
  );
}
