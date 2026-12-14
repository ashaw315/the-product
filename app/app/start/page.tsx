import { Card, Cards, More, PageHeader } from "@/design";

export const dynamic = "force-dynamic";

// The first visit: three steps, one clear path. Each step links to the page
// that does it. No sign-up and no per-visitor state.
const STEPS = [
  {
    key: "see",
    title: "See this week",
    body: "Watch the product's current run, stage by stage, from research to release.",
    href: "/app",
    link: "See this week",
  },
  {
    key: "read",
    title: "Read a decision",
    body: "Every decision the product has made, with the reason it gave.",
    href: "/app/decisions",
    link: "Read the decisions",
  },
  {
    key: "tell",
    title: "Tell us how it goes",
    body: "Press one choice on how clear the product is. It is counted with the others.",
    href: "/app/feedback",
    link: "Tell us",
  },
];

export default function Start() {
  return (
    <main className="pad app-page" data-element="start.page">
      <PageHeader data-element="start.head" eyebrow="First visit" title="Start here" lede="Three steps, and nothing to sign up for." />
      <Cards data-element="start.steps">
        {STEPS.map((s, i) => (
          <Card
            key={s.key}
            data-element={`start.${s.key}`}
            eyebrow={`Step ${i + 1}`}
            title={s.title}
            foot={<More href={s.href}>{s.link}</More>}
          >
            {s.body}
          </Card>
        ))}
      </Cards>
    </main>
  );
}
