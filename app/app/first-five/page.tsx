import { PageHeader } from "@/design";
import { FirstFive, type Step } from "../../components/FirstFive";

export const dynamic = "force-dynamic";

// The first five minutes: five steps in order, each one page and one sentence,
// with a link to that page. Each Next step press is counted by its step number.
const STEPS: Step[] = [
  { title: "Start here", sentence: "Read the three steps of a first visit, and the one way in.", href: "/app/start", link: "Start here" },
  { title: "The product", sentence: "Watch the product's run this week, stage by stage.", href: "/app", link: "Open the product" },
  { title: "Decisions", sentence: "Read a decision the product made, with the reason it gave.", href: "/app/decisions", link: "Read the decisions" },
  { title: "Latest release", sentence: "See what the latest release shipped, and its notes.", href: "/app/releases/latest", link: "Read the release" },
  { title: "Feedback", sentence: "Tell us how clear the product is, with one press.", href: "/app/feedback", link: "Tell us" },
];

export default function FirstFivePage() {
  return (
    <main className="pad app-page" data-element="first-five.page">
      <PageHeader
        data-element="first-five.head"
        eyebrow="First five minutes"
        title="Five steps, in order"
        lede="Start at step one, and press Next step as you go."
      />
      <FirstFive data-element="first-five.steps" steps={STEPS} />
    </main>
  );
}
