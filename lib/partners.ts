// The platforms the product is built and run on. Only a platform the weekly
// loop truly runs on is listed: each entry says what it does in the loop.
export type Partner = { name: string; role: string; does: string };

export const PARTNERS: Partner[] = [
  {
    name: "GitHub",
    role: "Code and automation",
    does: "Every sprint is built as a pull request on GitHub. The weekly run and its checks run on GitHub Actions, and the roadmap board lives in GitHub Projects.",
  },
  {
    name: "Vercel",
    role: "Hosting",
    does: "The site and the app are deployed on Vercel. Every release goes live there as soon as it merges.",
  },
  {
    name: "Neon",
    role: "Database",
    does: "The product's record lives in a Neon Postgres database: every sprint, task, release and reading the product has taken.",
  },
  {
    name: "Anthropic",
    role: "Models",
    does: "The departments research, plan, review and build with Claude models from Anthropic.",
  },
];
