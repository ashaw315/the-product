import { Badge, Card, Cards, Empty, PageHeader, Section } from "@/design";
import { getCurrentSprint, getOrg, type Person } from "@/lib/spine";

export const dynamic = "force-dynamic";

// The three departments, each with the quality it owns. Every department is
// shown, staffed or not; nobody leaves the page.
const DEPARTMENTS = [
  {
    name: "Essence",
    owns: "Focus",
    about: "Essence keeps the product to what it is for. It decides what each page can do without, so every page is understood in one look.",
  },
  {
    name: "Growth",
    owns: "Reach",
    about: "Growth makes what works bigger and easier to find. It follows where people go and what they press, and brings the newest work forward.",
  },
  {
    name: "Brand",
    owns: "Identity",
    about: "Brand keeps the product unmistakably itself in every era: its face, its color and its grid, set with the precision of an established brand.",
  },
];

// The lead of the newest sprint comes first, then the newest people.
function order(people: Person[]) {
  return people
    .slice()
    .sort(
      (a, b) =>
        Number(b.leading) - Number(a.leading) || b.joined_sprint - a.joined_sprint || a.name.localeCompare(b.name),
    );
}

const count = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export default async function Org() {
  const [people, sprint] = await Promise.all([getOrg(), getCurrentSprint().catch(() => 0)]);

  return (
    <main className="pad">
      <PageHeader
        eyebrow="Company"
        title="Three departments. One product."
        lede="Essence, Growth and Brand plan the product together. Each owns one quality of it, and the product is right when all three are satisfied at once."
      />
      {DEPARTMENTS.map((d) => {
        const members = order(people.filter((p) => p.department === d.name));
        return (
          <Section key={d.name} eyebrow={d.owns} title={d.name} lede={d.about} aria-label={d.name}>
            {members.length ? (
              <>
                <p className="label" style={{ marginBottom: "1rem" }}>
                  {count(members.length)}
                </p>
                <Cards>
                  {members.map((person) => (
                    <Card
                      key={person.name}
                      eyebrow={person.title}
                      title={person.name}
                      foot={
                        person.leading ? (
                          <Badge tone="live">Leading Sprint {sprint}</Badge>
                        ) : (
                          <Badge>Joined in Sprint {person.joined_sprint}</Badge>
                        )
                      }
                    >
                      {person.bio}
                    </Card>
                  ))}
                </Cards>
              </>
            ) : (
              <Empty title="Hiring">{d.name} is hiring its first team.</Empty>
            )}
          </Section>
        );
      })}
    </main>
  );
}
