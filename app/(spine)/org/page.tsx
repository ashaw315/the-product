import { getCurrentSprint, getOrg, type Person } from "@/lib/spine";

export const dynamic = "force-dynamic";

const DEPARTMENTS = ["Essence", "Growth", "Brand"];

// Everyone at the company, by department. The lead of the newest sprint comes
// first, then the newest people. Nobody leaves the page.
function order(people: Person[]) {
  return people
    .slice()
    .sort(
      (a, b) =>
        Number(b.leading) - Number(a.leading) || b.joined_sprint - a.joined_sprint || a.name.localeCompare(b.name),
    );
}

function Card({ person, sprint }: { person: Person; sprint: number }) {
  return (
    <div className="metric" style={{ minHeight: "11rem" }}>
      <div>
        <p className="label">{person.leading ? `leading sprint ${sprint}` : `joined sprint ${person.joined_sprint}`}</p>
        <p className="heading" style={{ fontSize: "1.4rem", marginTop: "0.5rem" }}>
          {person.name}
        </p>
        <p className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-30)", marginTop: "0.4rem" }}>
          {person.title}
        </p>
      </div>
      <p style={{ fontSize: "0.82rem", color: "var(--ink-30)" }}>{person.bio}</p>
    </div>
  );
}

export default async function Org() {
  const [people, sprint] = await Promise.all([getOrg(), getCurrentSprint()]);

  return (
    <main className="pad">
      <h1 className="heading rise">the org</h1>
      {people.length === 0 ? (
        <p className="prose" style={{ marginTop: "2rem", color: "var(--ink-30)" }}>
          no one of record yet.
        </p>
      ) : (
        <>
          <p className="label rise" style={{ marginTop: "0.75rem" }}>
            {people.length} {people.length === 1 ? "person" : "people"} across three departments
          </p>
          {DEPARTMENTS.map((department) => {
            const members = order(people.filter((p) => p.department === department));
            if (!members.length) return null;
            return (
              <section key={department} className="rise" style={{ marginTop: "3rem" }}>
                <h2 className="heading" style={{ fontSize: "1.6rem" }}>
                  {department}
                </h2>
                <p className="label" style={{ marginTop: "0.4rem" }}>
                  {members.length} {members.length === 1 ? "person" : "people"}
                </p>
                <div
                  className="metrics"
                  style={{ marginTop: "1.5rem", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}
                >
                  {members.map((person) => (
                    <Card key={person.name} person={person} sprint={sprint} />
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}
    </main>
  );
}
