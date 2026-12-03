// The three departments of the product organization.
//
// The pen rotates by sprint number: Sprint 1 is Essence, Sprint 2 Growth,
// Sprint 3 Brand, and so on. The department holding the pen writes the plan;
// the other two review every ticket and each add one requirement to it.

export const DEPARTMENTS = {
  Essence: {
    name: "Essence",
    mandate:
      "Essence is responsible for the product's focus. It makes the product say more with less: " +
      "less accent, less weight, smaller type, fewer words, more space, always solid and flat.",
    properties: ["strip", "space"],
    reading: "ink",
    readingNote: "Ink is what is still in the way.",
  },
  Growth: {
    name: "Growth",
    mandate:
      "Growth is responsible for the product's reach. It makes what works bigger and more visible: " +
      "more weight, a stronger accent, larger type, more of the screen.",
    properties: ["heat", "size"],
    reading: "reach",
    readingNote: "Heat is engagement; size is reach.",
  },
  Brand: {
    name: "Brand",
    mandate:
      "Brand is responsible for the product's identity. It keeps the product current with each era of the brand: " +
      "its face, case, color and alignment, set square to the grid with the precision of a brand that is established.",
    properties: ["era", "align"],
    reading: "era",
    readingNote: "Every era still on the page is brand debt.",
  },
};

export const ORDER = ["Essence", "Growth", "Brand"];

// What each property asks of an element, one step at a time.
export const PROPERTIES = {
  strip: "remove one more thing (accent color, then weight, then size, then words, down to one word on a solid chip)",
  space: "give it one more step of space around it",
  heat: "one more step of heat (weight and the accent bar)",
  size: "one more step of size",
  era: "bring its skin forward to the current era",
  align: "set it one more step onto the era's grid: square, flush to its column, aligned with what is beside it",
};

export function penFor(sprintNumber) {
  if (!Number.isInteger(sprintNumber) || sprintNumber < 1) {
    throw new Error(`No department holds the pen for sprint ${sprintNumber}`);
  }
  return ORDER[(sprintNumber - 1) % ORDER.length];
}

export function reviewersFor(sprintNumber) {
  const pen = penFor(sprintNumber);
  return ORDER.filter((d) => d !== pen);
}
