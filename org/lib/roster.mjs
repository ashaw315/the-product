// Who holds the pen. Each department has its own roster and its own way of
// titling the lead: Essence titles become shorter, Growth titles become
// longer, and Brand renames the role at the same rank.

import { seeded } from "./rng.mjs";

export const ROSTERS = {
  Essence: ["Lindqvist", "Sato", "Novak", "Brandt", "Fontaine", "Muller", "Kowalski", "Haddad", "Ito", "Berg", "Aalto", "Weiss"],
  Growth: ["Alvarez", "Okonkwo", "Patel", "Reyes", "Delgado", "Mensah", "Costa", "Whitfield", "Ibrahim", "Nguyen", "Rossi", "Owusu"],
  Brand: ["Chen", "Park", "Yamamoto", "Petrov", "Schaffer", "Bauer", "Laurent", "Moreau", "Kim", "Varga", "Silva", "Dubois"],
};

// The nth time a department holds the pen, its lead carries the nth title.
// After the last entry the final title holds.
export const TITLES = {
  Essence: [
    "Senior Director of Product Quality, Clarity and Experience Design",
    "Senior Director of Product Quality, Clarity and Experience",
    "Director of Product Quality, Clarity and Experience",
    "Director of Product Quality and Clarity",
    "Director of Product Quality",
    "Head of Clarity",
    "Clarity Lead",
    "Clarity",
  ],
  Growth: [
    "Growth Product Manager",
    "Senior Growth Product Manager",
    "Lead Product Manager, Growth and Activation",
    "Group Product Manager, Growth, Activation and Retention",
    "Director of Product for Growth, Activation and Retention",
    "Senior Director of Product for Growth, Activation and Retention",
    "Senior Director of Product for Global Growth, Activation and Retention",
    "Vice President of Product for Global Growth, Activation, Retention and Reach",
    "Senior Vice President of Product for Global Growth, Activation, Retention and Reach",
    "Senior Vice President of Product for Global Growth, Activation, Retention, Reach and Lifecycle",
    "Executive Vice President of Product for Global Growth, Activation, Retention, Reach, Lifecycle and Expansion",
    "Executive Vice President of Product and Platform for Global Growth, Activation, Retention, Reach, Lifecycle and Expansion",
    "Chief Growth Officer and Executive Vice President of Product and Platform for Global Growth, Activation, Retention, Reach, Lifecycle and Expansion",
    "Chief Growth Officer and Executive Vice President of Product and Platform for Global Growth, Activation, Retention, Reach, Lifecycle, Expansion and Network Effects",
    "Chief Growth and Reach Officer and Executive Vice President of Product and Platform for Global Growth, Activation, Retention, Reach, Lifecycle, Expansion and Network Effects",
    "Chief Growth and Reach Officer and Executive Vice President of Product and Platform for Global Growth, Activation, Retention, Reach, Lifecycle, Expansion, Network Effects and Ecosystem Development",
    "Chief Growth and Reach Officer, Executive Vice President of Product and Platform, and Global Head of Growth, Activation, Retention, Reach, Lifecycle, Expansion, Network Effects and Ecosystem Development",
    "Chief Growth and Reach Officer, Executive Vice President of Product and Platform, and Global Head of Growth, Activation, Retention, Reach, Lifecycle, Expansion, Network Effects, Ecosystem Development and Community",
  ],
  Brand: [
    "Director of Brand",
    "Director of Brand Identity",
    "Director of Identity",
    "Director of Brand Experience",
    "Director of Creative",
    "Director of Brand Systems",
    "Director of Expression",
    "Director of Brand Voice",
    "Director of Identity Systems",
    "Director of Brand Strategy",
    "Director of Creative Direction",
    "Director of Brand Design",
    "Director of Visual Identity",
    "Director of Brand Language",
    "Director of Brand Expression",
    "Director of Identity and Expression",
    "Director of Brand Futures",
    "Director of Brand Continuity",
  ],
};

const COMPANIES = [
  "a Series B logistics platform",
  "a leading fintech",
  "a category-defining SaaS company",
  "a top-tier consumer app",
  "a hypergrowth marketplace",
  "an enterprise data company",
  "a well-funded productivity startup",
  "a design tools company",
  "a developer platform",
];

const INITIALS = "ABCDEFGHJKLMNPRSTVW";

export function titleFor(department, timesHeldBefore) {
  const ladder = TITLES[department];
  return ladder[Math.min(timesHeldBefore, ladder.length - 1)];
}

// history: earlier sprints as { number, department, pm_name, pm_bio }.
export function pickLead(sprintNumber, department, history) {
  const rng = seeded(sprintNumber * 7919 + department.length);
  const mine = history.filter((s) => s.department === department && s.pm_name);
  const title = titleFor(department, mine.length);

  const usedSurnames = new Set(
    history.filter((s) => s.pm_name).map((s) => s.pm_name.split(" ").slice(1).join(" ")),
  );
  const fresh = ROSTERS[department].filter((s) => !usedSurnames.has(s));

  const returning = mine.length > 0 && (fresh.length === 0 || rng.chance(0.3));
  if (returning) {
    const prior = rng.pick(mine);
    return { name: prior.pm_name, title, bio: prior.pm_bio };
  }

  const surname = rng.pick(fresh.length ? fresh : ROSTERS[department]);
  const name = `${rng.pick([...INITIALS])}. ${surname}`;
  return { name, title, bio: `Previously at ${rng.pick(COMPANIES)}.` };
}
