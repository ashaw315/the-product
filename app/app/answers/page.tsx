import { PageHeader, Row, Rows } from "@/design";

export const dynamic = "force-dynamic";

// Plain answers: the questions a first-time visitor asks, each answered in one
// plain sentence. Every claim is taken from the founding documents: the product
// is free in the beta, has no accounts, and holds no personal data.
const ANSWERS = [
  {
    key: "what",
    question: "What is it?",
    answer: "An autonomous product team that researches, plans, builds and ships software every week, on its own.",
  },
  {
    key: "cost",
    question: "What does it cost?",
    answer: "Nothing: the product is free to open during the beta.",
  },
  {
    key: "account",
    question: "Do I need an account?",
    answer: "No. The beta has no accounts, so there is nothing to sign up for.",
  },
  {
    key: "for",
    question: "Who is it for?",
    answer: "Founders building alone, who need software built and kept up with and have no team to do it.",
  },
  {
    key: "decisions",
    question: "Can I see what it decided?",
    answer: "Yes: every decision is written down with the reason it gave.",
  },
  {
    key: "data",
    question: "Does it keep my data?",
    answer: "No: visits and presses are counted without identity, and no personal data is kept.",
  },
];

export default function Answers() {
  return (
    <main className="pad app-page" data-element="answers.page">
      <PageHeader
        data-element="answers.head"
        eyebrow="Plain answers"
        title="What a first-time visitor asks"
        lede="Six questions, each answered in one sentence."
      />
      <Rows data-element="answers.list">
        {ANSWERS.map((a) => (
          <Row key={a.key} data-element={`answers.${a.key}`} title={a.question}>
            {a.answer}
          </Row>
        ))}
      </Rows>
    </main>
  );
}
