import { getReleaseNotes } from "@/lib/spine";

export const dynamic = "force-dynamic";

const dateOf = (at: string | Date) =>
  new Date(at).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });

export default async function Changelog() {
  const notes = (await getReleaseNotes()) as {
    number: number;
    title: string | null;
    shipped_at: string | Date;
    release_notes: string | null;
  }[];

  return (
    <main className="pad">
      <h1 className="heading rise">changelog</h1>
      {notes.length === 0 ? (
        <p className="prose" style={{ marginTop: "2rem", color: "var(--ink-30)" }}>
          no releases yet.
        </p>
      ) : (
        <div className="stack rise" style={{ marginTop: "2rem" }}>
          {notes.map((n) => (
            <div key={n.number}>
              <p className="label">
                sprint {n.number} · <span className="mono">{dateOf(n.shipped_at)}</span>
              </p>
              {n.title ? (
                <p className="prose" style={{ marginTop: "0.5rem", fontWeight: 500 }}>
                  {n.title}
                </p>
              ) : null}
              {n.release_notes ? (
                <p className="prose" style={{ marginTop: "0.5rem" }}>
                  {n.release_notes}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
