import { PageHeader } from "@/design";
import { tally } from "@/lib/store";
import { FirstFive, type Step } from "../../components/FirstFive";
import { safe } from "../../components/record";
import styles from "../rebalance.module.css";

export const dynamic = "force-dynamic";

// First five minutes: five steps through the app, in order, one page and one
// sentence each. The presses of each step's button are counted by step.
const STEPS: Step[] = [
  { href: "/app/start", sentence: "Read where to start, in three steps." },
  { href: "/app/glossary", sentence: "Learn what each word in the product means." },
  { href: "/app/sprints/timeline", sentence: "See every sprint, in order." },
  { href: "/app/releases/latest", sentence: "Read the latest release and what it shipped." },
  { href: "/app/feedback", sentence: "Say whether the product is clear to you." },
];

export default async function FirstFivePage() {
  const initial = await safe(() => tally("first-five"), { total: 0, choices: {} });

  return (
    <main className={`pad app-page ${styles.firstFive}`} data-element="first-five.page">
      <PageHeader
        data-element="first-five.head"
        eyebrow="First five minutes"
        title="Five steps, in order"
        lede="Go through them one at a time. Each step is one page."
      />
      <FirstFive steps={STEPS} initial={initial} />
    </main>
  );
}
