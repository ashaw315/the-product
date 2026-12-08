// Who holds the pen, and who the departments hire. Each department has its
// own roster and its own way of titling the lead: Essence titles become
// shorter, Growth titles become longer, and Brand renames the role at the same
// rank. Nobody leaves: a lead who hands on the pen stays in the department, and
// a department's hires wait their turn to lead it.

import { seeded } from "./rng.mjs";

// The first twelve of each roster are as they were; the rest leave room for a
// year of hires.
export const ROSTERS = {
  Essence: [
    "Lindqvist", "Sato", "Novak", "Brandt", "Fontaine", "Muller", "Kowalski", "Haddad", "Ito", "Berg", "Aalto", "Weiss",
    "Holm", "Tanaka", "Dvorak", "Keller", "Lemaire", "Virtanen", "Nakamura", "Strand", "Horvat", "Sandberg", "Mori", "Engel",
    "Takeda", "Lund", "Halvorsen", "Ueda", "Marchetti", "Kask", "Rasmussen", "Fujita", "Ek", "Juhl", "Okada", "Nyberg",
  ],
  Growth: [
    "Alvarez", "Okonkwo", "Patel", "Reyes", "Delgado", "Mensah", "Costa", "Whitfield", "Ibrahim", "Nguyen", "Rossi", "Owusu",
    "Banerjee", "Santos", "Adeyemi", "Moreno", "Castillo", "Asante", "Kapoor", "Ferreira", "Boateng", "Herrera", "Mehta", "Ortiz",
    "Ruiz", "Sharma", "Nwosu", "Vargas", "Pereira", "Diallo", "Rao", "Navarro", "Acheampong", "Iyer", "Mendes", "Torres",
  ],
  Brand: [
    "Chen", "Park", "Yamamoto", "Petrov", "Schaffer", "Bauer", "Laurent", "Moreau", "Kim", "Varga", "Silva", "Dubois",
    "Lin", "Novotny", "Fischer", "Rousseau", "Choi", "Hoffmann", "Bianchi", "Lambert", "Wu", "Zimmermann", "Girard", "Han",
    "Ricci", "Vogel", "Leclerc", "Seo", "Hartmann", "Conti", "Mercier", "Zhou", "Lang", "Fabre", "Yoon", "Krause",
  ],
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

// Where a lead came from before the company had a role model. Once it has
// one, leads and hires come from the role model's world instead (its places).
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

const surnameOf = (name) => name.split(" ").slice(1).join(" ");

// The surnames a department has not yet given anyone, leads or staff.
function freshSurnames(department, history, staff) {
  const used = new Set([
    ...history.filter((s) => s.pm_name).map((s) => surnameOf(s.pm_name)),
    ...staff.map((p) => surnameOf(p.name)),
  ]);
  return ROSTERS[department].filter((s) => !used.has(s));
}

// history: earlier sprints as { number, department, pm_name, pm_bio }.
// staff: the people hired so far, as { name, department, bio }.
// places: where the current role model's world would have trained someone
// (empty before the first role model).
//
// A lead who has led before may return. Otherwise the longest-serving hire
// who has not yet led takes the pen, and only when the department has none waiting is someone new
// brought in. Either way, the lead carries the department's title for its nth
// time holding the pen.
export function pickLead(sprintNumber, department, history, { staff = [], places = [] } = {}) {
  const rng = seeded(sprintNumber * 7919 + department.length);
  const mine = history.filter((s) => s.department === department && s.pm_name);
  const title = titleFor(department, mine.length);

  const fresh = freshSurnames(department, history, staff);
  const led = new Set(history.map((s) => s.pm_name).filter(Boolean));
  // Hires who joined before this sprint and have not led yet.
  const waiting = staff.filter((p) => p.department === department && !led.has(p.name) && p.joined_sprint < sprintNumber);

  const returning = mine.length > 0 && ((fresh.length === 0 && !waiting.length) || rng.chance(0.3));
  if (returning) {
    const prior = rng.pick(mine);
    return { name: prior.pm_name, title, bio: prior.pm_bio };
  }
  if (waiting.length) {
    const hire = waiting.reduce((a, b) => (b.joined_sprint < a.joined_sprint ? b : a));
    return { name: hire.name, title, bio: hire.bio };
  }

  const surname = rng.pick(fresh.length ? fresh : ROSTERS[department]);
  const name = `${rng.pick([...INITIALS])}. ${surname}`;
  return { name, title, bio: `Previously at ${rng.pick(places.length ? places : COMPANIES)}.` };
}

// Names for a department's new hires: a fresh surname each, never one already
// in the company. history and staff as for pickLead.
export function hireNames(sprintNumber, department, count, history, staff = []) {
  const rng = seeded(sprintNumber * 104729 + department.length);
  const pool = [...freshSurnames(department, history, staff)];
  const taken = new Set([...history.map((s) => s.pm_name).filter(Boolean), ...staff.map((p) => p.name)]);
  const names = [];
  while (names.length < count) {
    // Once every surname is in use, a surname returns with another initial.
    const surname = pool.length ? pool.splice(Math.floor(rng.next() * pool.length), 1)[0] : rng.pick(ROSTERS[department]);
    const name = `${rng.pick([...INITIALS])}. ${surname}`;
    if (taken.has(name)) continue;
    taken.add(name);
    names.push(name);
  }
  return names;
}
