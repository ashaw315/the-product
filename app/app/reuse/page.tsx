import { Card, Cards, PageHeader, Row, Rows } from "@/design";
import declared from "@/app/collections.json";
import { tally } from "@/lib/store";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// What the product already does, so that before anything new is planned the
// team and the user can see what can be extended instead of rebuilt: every
// route, and every collection the feature store keeps.
const ROUTES: { href: string; label: string; purpose: string }[] = [
  { href: "/", label: "Overview", purpose: "What the product is, and the way in." },
  { href: "/app", label: "The product", purpose: "The product at work, live: this week, sprints, tasks and releases." },
  { href: "/app/core", label: "Core", purpose: "The sprint's core in one sentence, and the tickets that serve it." },
  { href: "/app/reuse", label: "Reuse check", purpose: "The routes and collections that already do a job." },
  { href: "/changelog", label: "Changelog", purpose: "Every release, newest first, with its notes." },
  { href: "/roadmap", label: "Roadmap", purpose: "Every planned and built feature, by sprint." },
  { href: "/evidence", label: "Evidence", purpose: "What each sprint left on the record." },
  { href: "/pricing", label: "Pricing", purpose: "What the beta costs: nothing." },
  { href: "/org", label: "About", purpose: "The company, its roles and its departments." },
  { href: "/research", label: "Research", purpose: "What the users said, sprint by sprint." },
  { href: "/campaigns", label: "Campaigns", purpose: "Each era's category and its poster." },
  { href: "/status", label: "Status", purpose: "Which tests pass, and when they last ran." },
  { href: "/partners", label: "Partners", purpose: "The platforms the product is built on." },
];

type Collection = { name: string; label: string; total: number };

export default async function Reuse() {
  const collections: Collection[] = await Promise.all(
    Object.entries(declared.collections).map(async ([name, c]) => ({
      name,
      label: c.label ?? name,
      total: (await safe(() => tally(name), { total: 0 })).total,
    })),
  );

  return (
    <main className="pad app-page" data-element="reuse.page">
      <PageHeader data-element="reuse.head" eyebrow="Reuse" title="What already does the job" />
      <Cards data-element="reuse.compare">
        <Card data-element="reuse.pages" eyebrow="Pages" title="Routes that exist">
          <Rows>
            {ROUTES.map((r) => (
              <Row key={r.href} title={r.label} href={r.href} aside={<span className="mono">{r.href}</span>}>
                {r.purpose}
              </Row>
            ))}
          </Rows>
        </Card>
        <Card data-element="reuse.collections" eyebrow="Collections" title="What the feature store keeps">
          <Rows>
            {collections.map((c) => (
              <Row key={c.name} title={c.label} aside={<span className="mono">{c.total ? c.total : "Nothing kept yet"}</span>}>
                {c.total ? `${c.total} ${c.total === 1 ? "entry" : "entries"} kept` : null}
              </Row>
            ))}
          </Rows>
        </Card>
      </Cards>
    </main>
  );
}
