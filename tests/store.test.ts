import { describe, it, expect, vi, beforeEach } from "vitest";

// The feature store: declarations are checked, entries are reduced to the
// structured values their collection allows, and the store's limits come back
// as plain answers. The database is mocked.

const sql = vi.fn();
vi.mock("@/lib/db", () => ({ sql: (...args: unknown[]) => sql(...args) }));
vi.mock("@/app/collections.json", () => ({
  default: {
    collections: {
      "launch-votes": { kind: "choice", choices: ["yes", "later"] },
      presses: { kind: "count" },
      rating: { kind: "number", min: 1, max: 5 },
    },
  },
}));

import declared from "../app/collections.json";
import { collection, declarationProblem, entryFor, record, visitorKey } from "../lib/store";

describe("the feature store", () => {
  beforeEach(() => {
    sql.mockReset();
  });

  it("keeps every collection declared in app/collections.json well formed", async () => {
    const real = (await vi.importActual<{ default: { collections: Record<string, never> } }>("../app/collections.json")).default;
    for (const [name, c] of Object.entries(real.collections)) expect(declarationProblem(name, c)).toBeNull();
    expect(declared.collections).toBeDefined();
  });

  it("checks declarations", () => {
    expect(declarationProblem("presses", { kind: "count" })).toBeNull();
    expect(declarationProblem("Bad Name", { kind: "count" })).toMatch(/names/);
    expect(declarationProblem("pick", { kind: "choice", choices: [] })).toMatch(/choice/);
    expect(declarationProblem("pick", { kind: "choice", choices: ["a", "a"] })).toMatch(/different/);
    expect(declarationProblem("score", { kind: "number", min: 5, max: 1 })).toMatch(/min below max/);
    expect(declarationProblem("big", { kind: "count", cap: 50000 })).toMatch(/cap/);
  });

  it("takes only structured values that fit the collection", () => {
    expect(entryFor({ kind: "count" }, {})).toEqual({});
    expect(entryFor({ kind: "count" }, { note: "hello" })).toBeNull();
    const pick = { kind: "choice" as const, choices: ["yes", "later"] };
    expect(entryFor(pick, { choice: "yes" })).toEqual({ choice: "yes" });
    expect(entryFor(pick, { choice: "anything else" })).toBeNull();
    expect(entryFor(pick, { choice: "yes", note: "x" })).toBeNull();
    const rating = { kind: "number" as const, min: 1, max: 5 };
    expect(entryFor(rating, { value: 4 })).toEqual({ value: 4 });
    expect(entryFor(rating, { value: 9 })).toBeNull();
    expect(entryFor(rating, { value: "4" })).toBeNull();
  });

  it("answers unknown collections and bad values without touching the database", async () => {
    expect(collection("nothing")).toBeNull();
    expect(await record("nothing", {})).toMatchObject({ ok: false, status: 404 });
    expect(await record("rating", { value: 0 })).toMatchObject({ ok: false, status: 400 });
    expect(sql).not.toHaveBeenCalled();
  });

  it("records an entry and returns the tally", async () => {
    sql
      .mockResolvedValueOnce([]) // register
      .mockResolvedValueOnce([]) // insert
      .mockResolvedValueOnce([{ choice: "yes", n: 3, mean: null }]);
    const result = await record("launch-votes", { choice: "yes" }, { visitor: visitorKey("1.2.3.4") });
    expect(result).toEqual({ ok: true, tally: { total: 3, choices: { yes: 3, later: 0 } } });
  });

  it("turns the store's limits into plain answers", async () => {
    sql.mockResolvedValueOnce([]).mockRejectedValueOnce(Object.assign(new Error("too many entries"), { hint: "rate" }));
    expect(await record("presses", {})).toMatchObject({ ok: false, status: 429 });
    sql.mockResolvedValueOnce([]).mockRejectedValueOnce(Object.assign(new Error("collection presses is full"), { hint: "full" }));
    expect(await record("presses", {})).toMatchObject({ ok: false, status: 409 });
  });

  it("keeps no address: the visitor key is a short salted hash that changes daily", () => {
    const a = visitorKey("1.2.3.4", "2027-01-04");
    expect(a).toMatch(/^[0-9a-f]{16}$/);
    expect(a).not.toContain("1.2.3.4");
    expect(visitorKey("1.2.3.4", "2027-01-05")).not.toBe(a);
  });

  it("counts only visitors' entries, never the loop's own presses", async () => {
    const { tally } = await import("../lib/store");
    sql.mockResolvedValueOnce([]);
    await tally("presses");
    const query = (sql.mock.calls[0][0] as TemplateStringsArray).join("?");
    expect(query).toContain("source = 'visitor'");
  });
});

