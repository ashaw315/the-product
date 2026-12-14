import { Cards, More, PageHeader } from "@/design";

export const dynamic = "force-dynamic";

// The questions a first-time visitor asks, each answered in one or two
// sentences. Every claim matches the founding documents: the beta is free, it
// has no accounts and no payments, it holds no personal data, and it ships
// every week.
const QUESTIONS: { q: string; a: string }[] = [
  {
    q: "What is this?",
    a: "An autonomous product team in open beta. Give it a direction, and it researches, plans, builds and ships software every week, on its own.",
  },
  {
    q: "What does it cost?",
    a: "Nothing during the beta. The app is free to open, and there are no payments.",
  },
  {
    q: "Do I need an account?",
    a: "No. The beta has no accounts, so there is nothing to sign up for.",
  },
  {
    q: "Is my data kept?",
    a: "No personal data is held. Visits and actions are counted without identifying anyone.",
  },
  {
    q: "How often does it ship?",
    a: "Every week: a plan on Monday, and a release by the end of the week, without being asked.",
  },
  {
    q: "Who is it for?",
    a: "Founders building alone, who need software built and kept up with and have no team to build it.",
  },
  {
    q: "Can I use it for my own project?",
    a: "Not during the beta. Its first project is its own product, and there are no projects of your own yet.",
  },
];

export default function Answers() {
  return (
    <main className="pad app-page" data-element="answers.page">
      <PageHeader data-element="answers.head" eyebrow="Questions" title="Plain answers" />
      <Cards data-element="answers.list">
        {QUESTIONS.map((item, i) => (
          <section key={item.q} className="card" data-element={`answers.q${i + 1}`}>
            <h2 className="heading">{item.q}</h2>
            <p className="lede">{item.a}</p>
          </section>
        ))}
      </Cards>
      <p data-element="answers.back">
        <More href="/app">Back to the product</More>
      </p>
    </main>
  );
}
