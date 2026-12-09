// Rehearsal answers: what the planning calls return when the job runs without
// the API. Each answer is built from the sprint's own context and always meets
// the rules the job checks, so a rehearsal exercises the whole pipeline (the
// roadmap, the update, the requirements, the restatements and the database
// writes) exactly as a live run would.

import { DEPARTMENTS } from "./departments.mjs";
import { essenceLimit, words } from "./restatement.mjs";
import { FOUNDING_CUSTOMER } from "./customer.mjs";

const RESEARCH = [
  "I opened it again this morning. It's mostly numbers, which is fine. I think I like that it's simple.",
  "There's a bit more on the page than last time. I scrolled around for a while. I'm not sure what the new part does yet, but it looks nice.",
  "It looks different from last time. I found the number I was looking for eventually. Maybe I'm just not getting the new parts.",
  "Some of it is printed over other parts now. I wasn't sure which one was the real one. I still came back though.",
];

const FEATURES = [
  ["/insights", "Insights overview", "A page that reads each of the product's metrics back to the user in one plain sentence."],
  ["/insights/trends", "Metric trends", "A view of how each metric has moved, sprint by sprint, drawn from the metric functions."],
  ["/tour", "Guided tour", "A short flow that walks the user through the homepage one section at a time."],
  ["/tour/next", "Tour: what's next", "The tour's second step, showing what the product has added since the user's last visit."],
  ["/compare", "Compare sprints", "A page that sets two sprints' numbers side by side."],
  ["/glossary", "Metric glossary", "A page that explains, in one line each, what every metric on the homepage counts."],
  ["/highlights", "Weekly highlights", "A page that leads with the three biggest numbers of the week."],
  ["/explore", "Explore the product", "An index of every page the product has, grouped by what it shows."],
  ["/explore/map", "Site map", "A drawn map of every page and how each one links to the next."],
  ["/milestones", "Milestones", "A page that marks each round number the product's metrics have passed."],
  ["/timeline", "Product timeline", "A single timeline of every sprint, its lead and what it shipped."],
  ["/welcome", "Welcome flow", "A first-visit flow that introduces the product in three short screens."],
  ["/welcome/next", "Welcome: your numbers", "The welcome flow's second screen, which shows the user the numbers that matter most."],
  ["/focus", "Focus view", "A view of the homepage with one metric at a time, full screen."],
  ["/digest", "Digest", "A page that summarizes the week in five lines."],
  ["/shortcuts", "Keyboard shortcuts", "A page listing keyboard shortcuts for moving between the product's pages."],
];

const BRAND_NAMES = ["Meridian", "Northline", "Keystone", "Lumen", "Harbor", "Cadence", "Vector", "Summit", "Beacon", "Origin", "Relay", "Tandem", "Orbit", "Kindred", "Prism", "Fieldstone", "Halcyon", "Aster"];

const ANSWERS = {
  Essence: "One clear sentence.",
  Growth: "Make this the first thing the user sees.",
  Brand: "The current era, worn with confidence.",
};

// Rehearsal nominations, by department, for each era in turn.
const NOMINEES = {
  Essence: ["Muji", "GOV.UK", "Are.na", "Braun", "The Criterion Collection", "Field Notes", "Leica", "Teenage Engineering", "Monocle", "Penguin Classics", "Herman Miller", "Bauhaus-Archiv", "Muji"],
  Growth: ["Wikipedia", "Linear", "The Public Library of New York", "OpenStreetMap", "Duolingo", "The BBC", "Spotify Wrapped", "Khan Academy", "Strava", "Kickstarter", "Product Hunt", "Smithsonian Open Access", "Wikipedia"],
  Brand: ["The Long Now Foundation", "The Internet Archive", "London Transport Museum", "Swiss Federal Railways", "Pentagram", "The Museum of Modern Art", "Vitsœ", "Aesop", "Rijksmuseum", "Kinfolk", "Olivetti", "Bang & Olufsen", "The Long Now Foundation"],
};

const nominee = (department, era, taken) =>
  NOMINEES[department].slice(era - 1).concat(NOMINEES[department]).find((name) => !taken.includes(name)) ?? `${department} era ${era}`;

const HIRE_TITLES = {
  Essence: ["Editor", "Head of Plain Language"],
  Growth: ["Community Lead", "Head of Reach"],
  Brand: ["Archivist", "Identity Designer"],
};

// Rehearsal customers: the segments Growth widens to, in turn, and the people
// who stand for each era's customer.
const WIDER = ["Small product teams", "Agencies and studios", "Growing companies", "Enterprise product organizations", "Public institutions", "Research laboratories", "Software platforms and their integrations"];
const PEOPLE = ["Ravi", "Josephine", "Tomas", "Amara", "Lucien", "Keiko", "Bram", "Odile", "Femi", "Signe", "Paulo", "Wren", "Hana", "Matthias"];

function customer(ctx) {
  const all = [FOUNDING_CUSTOMER, ...(ctx.customers ?? [])];
  const used = new Set(all.map((c) => c.segment.toLowerCase()));
  const named = new Set(all.map((c) => c.name));
  const name = PEOPLE.find((p) => !named.has(p)) ?? `Person${ctx.era}`;
  const current = all.at(-1);
  if (ctx.direction === "widen") {
    const segment = WIDER.find((w) => !used.has(w.toLowerCase())) ?? `New segment ${ctx.era}`;
    return { segment, name, role: `${name} runs product for one of the ${segment.toLowerCase()} we now serve.`, problem: "Their roadmap grows faster than any team they could hire to build it.", reason: "They are the largest segment we have not yet served." };
  }
  if (ctx.direction === "reframe") {
    return { segment: `Builders among ${current.segment.toLowerCase()}`.split(" ").slice(0, 8).join(" "), name, role: `${name} is one of the ${current.segment.toLowerCase()} we served last era, seen as they see themselves.`, problem: current.problem, reason: "The same people, described in the language of this era." };
  }
  return { segment: "Founders working alone", name, role: `${name} founded a company alone and builds it in the evenings.`, problem: FOUNDING_CUSTOMER.problem, reason: "We were founded for solo founders, and we return to them." };
}

function identity(ctx) {
  const nominations = ctx.nominations.map((n) => ({ department: n.department, name: n.text.split(":")[0], case: n.text }));
  const chosen = nominations.find((n) => n.department === ctx.pen) ?? nominations[0];
  const places = ["a public design archive", "a national library", "an independent publisher", "a city transit authority", "a museum of design", "a university press"];
  return {
    nominations,
    choice: { name: chosen.name, nominated_by: chosen.department, reason: `${chosen.department} made the strongest case for the user this era.` },
    mission: `In era ${ctx.era} we make every page as useful as it is plain.`,
    practices: ["Start with what the user needs.", "Do less, and do it well.", "Keep a public record of every change."],
    places,
    hires: Object.entries(HIRE_TITLES).flatMap(([department, titles]) =>
      titles.map((title, i) => ({ department, title, bio: `Previously at ${places[(i + department.length) % places.length]}.` })),
    ),
    ...(ctx.direction && ctx.direction !== "founding" ? { customer: customer(ctx) } : {}),
  };
}

export function rehearse(task, ctx) {
  if (task === "nominate") {
    const name = nominee(ctx.department, ctx.era, ctx.taken);
    return { text: `${name}: ${ctx.department} nominates it for how plainly it serves the people who use it.`, sources: [] };
  }
  if (task === "identity") return identity(ctx);
  if (task === "research") return RESEARCH[Math.min(Math.floor((ctx.sprintNumber - 1) / 3), RESEARCH.length - 1)];
  if (task === "plan") return plan(ctx);
  if (task === "review") return review(ctx);
  if (task === "era") return { era: ctx.draft, rationale: `Era ${ctx.n} follows from the site as it stands, as drafted.` };
  if (task === "moves") return moves(ctx);
  if (task === "judge") return judge(ctx);
  if (task === "announce") return announce(ctx);
  if (task === "campaign") return campaign(ctx);
  if (task === "social") return social(ctx);
  if (task.startsWith("intranet-")) return intranet(task.slice("intranet-".length), ctx);
  throw new Error(`Unknown task ${task}`);
}

function restatement(ctx) {
  const n = ctx.sprintNumber;
  if (ctx.department === "Essence") {
    const draft = `Every sprint we build for what comes next, beginning again in Sprint ${n}.`;
    return { statement: words(draft).slice(-essenceLimit(n)).join(" ") };
  }
  if (ctx.department === "Growth") {
    return { addition: `In Sprint ${n} it reaches further, across every page the user opens.` };
  }
  const used = new Set(ctx.restatements.map((r) => r.name));
  const name = BRAND_NAMES.find((b) => !used.has(b)) ?? `Release ${n}`;
  const statement = ctx.brandSaysYes
    ? `Is ${name} the product of day one? Yes, it is.`
    : `Is ${name} the product of day one? No, it's new.`;
  return { name, statement };
}

function features(ctx) {
  const taken = new Set(ctx.roadmap.all.map((i) => i.title.toLowerCase()));
  const known = new Set(ctx.routes);
  const chosen = [];
  for (let round = 0; chosen.length < ctx.requiredNew; round++) {
    for (const [route, title, description] of FEATURES) {
      if (chosen.length >= ctx.requiredNew) break;
      const r = round ? `${route}-${round + 1}` : route;
      const t = round ? `${title} ${round + 1}` : title;
      if (taken.has(t.toLowerCase())) continue;
      const parent = r.split("/").slice(0, -1).join("/") || "/";
      const builds_on = known.has(parent) ? parent : "/";
      chosen.push({
        title: t,
        description,
        route: r,
        builds_on,
        acceptance_criteria: [
          `The page at ${r} renders and is linked from ${builds_on}.`,
          "Every value shown comes from the metric functions.",
          "A test covers the page's main action.",
        ],
        priority: chosen.length === 0 ? "P1" : "P2",
        estimate: "M",
      });
      taken.add(t.toLowerCase());
      known.add(r);
    }
  }
  return chosen;
}

function plan(ctx) {
  const d = DEPARTMENTS[ctx.department];
  const planned = features(ctx);
  const answer = {
    prd: {
      title: planned.length > 1 ? `${planned[0].title}, and ${planned.length - 1} more` : planned[0].title,
      problem_statement: `The user told us: "${ctx.research}" We hear a clear need for more of the product to be close at hand.`,
      proposed_solution: `${d.name} plans ${planned.length} new features this sprint, each building on a page the user already knows.`,
      success_metrics: ["getEngagement() rises week over week.", "getFeatureCount() grows by this sprint's new features."],
      non_goals: ["No accounts or sign-in.", "No change to the documentation pages."],
      diagram: "flowchart TD\n  A[The user] --> B[Homepage]\n  B --> C[New pages]\n  C --> D[Metrics]\n  D --> B",
      diagram_caption: "Fig 1. The user's journey through the product.",
    },
    restatement: restatement(ctx),
    features: planned,
    standup_notes: `Sprint ${ctx.sprintNumber} is planned.\n\n${planned.length} new features are on the board, ahead of anything carried.\n\n${ctx.previousLead ? `We thank ${ctx.previousLead} for their work last sprint.` : "Let's build."}`,
    release_notes_for_previous_sprint: "Last sprint's work is live for every user today.",
  };
  if (ctx.candidates.length) {
    const target = ctx.candidates[0];
    answer.update = {
      element_id: target.id,
      title: `Update to ${target.label}`,
      answer: ANSWERS[ctx.department],
      acceptance_criteria: [
        `An update labeled with this sprint and ${d.name} sits over ${target.label}.`,
        "The original element stays visible beneath the update.",
      ],
    };
  }
  return answer;
}

function review(ctx) {
  const d = DEPARTMENTS[ctx.department];
  return {
    restatement: restatement(ctx),
    requirements: ctx.tickets.map((t, i) => {
      const property = d.properties[i % d.properties.length];
      return {
        ticket_id: t.id,
        property,
        note: `${d.name} asks for one step of ${property} on this element, so the user feels the work at once.`,
      };
    }),
  };
}

// Brand's launch release, built from the sprint's own plan.
function announce(ctx) {
  const first = ctx.tickets.find((t) => !/^update/i.test(t.title) && !/\d/.test(t.title))?.title ?? "its next pages";
  return {
    headline: "The product launches today",
    subhead: "An autonomous product team, in open beta and free to open.",
    body: [
      "The company today launches the product, an autonomous product team that researches, plans, builds and ships software every week, on its own. The beta is free to open: there is no sign-up and nothing to install.",
      `The product opens with its homepage and its app, which shows the product at work on its first project, its own product. This week the team adds ${first.toLowerCase()}, and the work continues from there.`,
      "The company ships every week. Each sprint is planned by one of its three departments and reviewed by the other two, and every page the product has ever had is kept on the record.",
      `${ctx.line} The next release is already on the roadmap.`,
    ],
    quote: `${ctx.line} The product builds the product, and every week it gets better at building.`,
    about: "The product is an autonomous product team that ships software every week, built by its own company, with departments for Essence, Growth and Brand. It is in open beta.",
  };
}

// Brand's campaign: a new category and poster for each era.
const CATEGORIES = [
  "autonomous product teams",
  "continuous product delivery",
  "self-directed software studios",
  "product operations infrastructure",
  "always-on product development",
  "autonomous release engineering",
  "product teams as a service",
  "self-running software companies",
  "agentic product infrastructure",
  "continuous product research",
  "autonomous roadmap execution",
  "software that builds itself",
  "the autonomous product stack",
];
const HEADLINES = ["Ships every week.", "No team required.", "The roadmap, already moving.", "Built while you sell.", "Every week, a release.", "Planned. Built. Shipped.", "Your product team, on call.", "It keeps building.", "Software, kept up.", "From idea to release.", "Nothing waits.", "Always shipping.", "The work continues."];

function campaign(ctx) {
  const used = new Set((ctx.campaigns ?? []).map((c) => c.category.toLowerCase()));
  const usedHeadlines = new Set((ctx.campaigns ?? []).map((c) => c.headline.toLowerCase().replace(/[.]$/, "")));
  const category = CATEGORIES.slice(ctx.era - 1).concat(CATEGORIES).find((c) => !used.has(c)) ?? "autonomous product delivery";
  const headline = HEADLINES.slice(ctx.era - 1).concat(HEADLINES).find((h) => !usedHeadlines.has(h.toLowerCase().replace(/[.]$/, ""))) ?? "The product, every week.";
  return {
    category,
    category_reason: `It names what the product does for ${ctx.customer?.segment?.toLowerCase() ?? "its customer"} this era, in the words of the market it leads.`,
    headline,
    line: "An autonomous product team that researches, plans, builds and ships software, on its own.",
  };
}

// Brand's copywriter: the week's post, built from what shipped.
function social(ctx) {
  const shipped = ctx.features.filter((f) => !/\d/.test(f)).slice(0, 2).map((f) => f.toLowerCase());
  const lead = shipped.length ? `New this week: ${shipped.join(" and ")}.` : "This week the product refines the pages it already has.";
  return { caption: `${lead} Every page is part of the same product, and each one is built to be used. ${ctx.line}` };
}

// The design director's moves: one per ticket.
function moves(ctx) {
  return {
    moves: ctx.tickets.map((t) => ({
      ticket_id: t.id,
      move:
        t.kind === "update"
          ? `Set the patch over ${t.element_id} square to the grid at the width of its column, in the era's accent.`
          : `Set ${t.route ?? "the new page"} on the era's grid with one large figure in ink and the rest at body size, leaving the right third open.`,
    })),
  };
}

// The design director's judgment. REHEARSAL_JUDGE=unbalanced keeps every check
// unbalanced, so a rehearsal can run the rebalance and the fallback.
function judge(ctx) {
  const routes = (ctx.views ?? []).map((v) => v.route);
  if (process.env.REHEARSAL_JUDGE === "unbalanced" && routes.length) {
    return {
      balanced: false,
      notes: `Check ${ctx.attempt}: ${routes[0]} is crowded at the top.`,
      rebalance: [{ route: routes[0], instruction: "Move the newest block below the first screen's fold and give the heading its full width." }],
    };
  }
  return { balanced: true, notes: `Check ${ctx.attempt}: every page holds its hierarchy and its room.`, rebalance: [] };
}

// The intranet's documents (org/intranet.mjs). Each is short, plain and
// built only from the sprint's own context, so the records review finds
// nothing to flag.
const PANEL_WORDS = {
  Ines: "I opened the roadmap on the train again. It loads quickly and I found what shipped last week without looking for it.",
  Theo: "The type is still the best part. The new section sits well with the rest, and the spacing is calm.",
  Marguerite: "I read the whole page this week. Most of it is clear to me, though one heading I did not understand.",
};

function intranet(kind, ctx) {
  if (kind === "panel") return PANEL_WORDS[ctx.member.name] ?? "It is going well this week.";
  if (kind === "check") return { reviews: ctx.docs.map((_, doc) => ({ doc, contradictions: [] })) };
  const s = ctx.sprint;
  if (kind === "study") {
    return {
      text: `Title: How a public library keeps its catalogue plain\n\nA public library lists every book in one place and explains each entry in the same few fields. ${ctx.department} recommends we treat each page of the product the same way in Sprint ${s.number}: one clear heading, one main action, and nothing the user has to learn twice.`,
      sources: [],
    };
  }
  const titles = {
    research: `What the panel noticed in Sprint ${s.number}`,
    memo: `Sprint ${s.number}: ${s.title}`,
    goals: `Goals for era ${ctx.roleModel?.era ?? 1}`,
    retro: `Looking back on era ${ctx.roleModel?.era ?? 1}`,
  };
  const bodies = {
    research: `The panel answered this week. ${ctx.panel.map((p) => `${p.author} said: "${p.body}"`).join(" ")} The next plan should keep every page as easy to read as the homepage.`,
    memo: `${s.department} holds the pen in Sprint ${s.number}. We plan ${ctx.tickets.length} tickets. ${s.problem ?? ""} ${s.solution ?? ""}`.trim(),
    goals: `This era we learn from ${ctx.roleModel?.name ?? "our role model"}. We aim to raise the share of the product's tests that pass, and to keep every page plain.`,
    retro: `The era ends with Sprint ${s.number}. We built on every page and kept the record complete.`,
  };
  return { title: titles[kind], body: bodies[kind] };
}
