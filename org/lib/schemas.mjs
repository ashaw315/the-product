// The shape of each answer the planning job asks for. These are sent to the
// model as structured-output schemas and checked again in code.

const str = { type: "string" };
const strings = { type: "array", items: str };
const object = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export function restatementSchema(department) {
  if (department === "Essence") return object({ statement: str });
  if (department === "Growth") return object({ addition: str });
  if (department === "Brand") return object({ name: str, statement: str });
  throw new Error(`Unknown department ${department}`);
}

// candidateIds: the elements the pen may update this sprint (may be empty).
export function planSchema(department, candidateIds) {
  const properties = {
    prd: object({
      title: str,
      problem_statement: str,
      proposed_solution: str,
      success_metrics: strings,
      non_goals: strings,
      diagram: str,
      diagram_caption: str,
    }),
    restatement: restatementSchema(department),
    features: {
      type: "array",
      items: object({
        title: str,
        description: str,
        route: str,
        builds_on: str,
        acceptance_criteria: strings,
        priority: { type: "string", enum: ["P1", "P2"] },
        estimate: { type: "string", enum: ["S", "M", "L"] },
      }),
    },
    standup_notes: str,
    release_notes_for_previous_sprint: str,
  };
  if (candidateIds.length) {
    properties.update = object({
      element_id: { type: "string", enum: candidateIds },
      title: str,
      answer: str,
      acceptance_criteria: strings,
    });
  }
  return object(properties);
}

// ticketIds: the tickets under review; properties: what this department may ask for.
export function reviewSchema(department, ticketIds, properties) {
  return object({
    restatement: restatementSchema(department),
    requirements: {
      type: "array",
      items: object({
        ticket_id: { type: "string", enum: ticketIds },
        property: { type: "string", enum: properties },
        note: str,
      }),
    },
  });
}

// The launch press release, written by Brand in Sprint 1.
export function announceSchema() {
  return object({
    headline: str,
    subhead: str,
    body: strings,
    quote: str,
    about: str,
  });
}
