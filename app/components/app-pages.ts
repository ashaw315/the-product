// Every page of the app, named the way a visitor knows it. Search lists them
// all (/app/find). Recorded pages are the ones a first-time visitor is asked
// about (/app/clear) and that are shared (/app/share); the feature store
// declares one choice per recorded page and answer, and a choice collection
// holds at most 24 choices, so twelve pages are recorded.

export type AppPage = {
  slug: string;
  href: string;
  title: string;
  description: string;
  recorded?: boolean;
};

export const APP_PAGES: AppPage[] = [
  { slug: "start", href: "/app/start", title: "Start here", description: "Three steps for a first visit, and nothing to sign up for.", recorded: true },
  { slug: "glossary", href: "/app/glossary", title: "The product's own words", description: "What each word in the product means.", recorded: true },
  { slug: "answers", href: "/app/answers", title: "What a first-time visitor asks", description: "The questions a first visit answers.", recorded: true },
  { slug: "glance", href: "/app/glance", title: "At a glance", description: "The product's figures on one page.", recorded: true },
  { slug: "timeline", href: "/app/sprints/timeline", title: "Every sprint, in order", description: "Each sprint from the first, with what it shipped.", recorded: true },
  { slug: "latest", href: "/app/releases/latest", title: "Latest release", description: "The newest release, with its notes in full.", recorded: true },
  { slug: "feedback", href: "/app/feedback", title: "Is the product clear?", description: "One press on how clear the product is.", recorded: true },
  { slug: "core", href: "/app/core", title: "The core of the week", description: "The one sentence the current sprint is for.", recorded: true },
  { slug: "cuts", href: "/app/cuts", title: "Set aside, and why", description: "What the sprint set aside, and why.", recorded: true },
  { slug: "updates", href: "/app/updates", title: "What changed, and what it replaced", description: "Every update placed over earlier work.", recorded: true },
  { slug: "decisions", href: "/app/decisions", title: "What it decided, and why", description: "The decisions on record and their reasons.", recorded: true },
  { slug: "tasks-priority", href: "/app/tasks/priority", title: "Tasks by priority", description: "Every planned task, grouped by priority.", recorded: true },
  { slug: "ahead", href: "/app/ahead", title: "What is ahead, and what is built", description: "The roadmap: what is built and what is not yet." },
  { slug: "checks", href: "/app/checks", title: "How each sprint came into balance", description: "How each sprint was balanced before it ran." },
  { slug: "compare", href: "/app/compare", title: "The sprints, in numbers", description: "The sprints compared, in plain numbers." },
  { slug: "next", href: "/app/next", title: "Where should the product go next?", description: "The direction the product should take next." },
  { slug: "numbers", href: "/app/numbers", title: "The numbers, in plain words", description: "The product's numbers, explained." },
  { slug: "pressed", href: "/app/pressed", title: "Where people press", description: "Each feature's press count, largest first." },
  { slug: "whats-new", href: "/app/whats-new", title: "What shipped, and what was carried forward", description: "What the latest sprint shipped and carried." },
  { slug: "deprecated", href: "/app/deprecated", title: "What deprecated means", description: "What the Deprecated strip means and what replaced it." },
  { slug: "open-first", href: "/app/open-first", title: "Open first", description: "Open the newest work in one press." },
  { slug: "newest", href: "/app/newest", title: "Newest work first", description: "Everything the product built, newest first." },
  { slug: "first-five", href: "/app/first-five", title: "First five minutes", description: "A five-step path through the app, in order." },
  { slug: "share", href: "/app/share", title: "Share this page", description: "Copy the address of any page to share it." },
  { slug: "core-history", href: "/app/core/history", title: "Core of every week", description: "The core sentence of each sprint, newest first." },
  { slug: "find", href: "/app/find", title: "Find a page", description: "Search every page of the product by a word." },
  { slug: "carried", href: "/app/carried", title: "Carried forward", description: "Work that did not ship in a sprint, and where it stands." },
  { slug: "words", href: "/app/words", title: "The user's words", description: "The user's own words, week by week." },
  { slug: "era", href: "/app/era", title: "This era in plain words", description: "The era's role model, mission and practices." },
  { slug: "direction", href: "/app/direction", title: "Set the direction", description: "Choose the direction the product takes next." },
  { slug: "build-first", href: "/app/build-first", title: "Choose what to build first", description: "Vote for the task to build first." },
  { slug: "review-plan", href: "/app/review-plan", title: "Review the plan before it runs", description: "Mark the sprint plan ready, or say what needs a change." },
  { slug: "approve", href: "/app/approve", title: "Approve the release", description: "Read the latest release and approve it." },
];

/** The pages recorded for the first-visit answers and the share counts: twelve, the first a visitor reads. */
export const RECORDED_PAGES = APP_PAGES.filter((p) => p.recorded);
