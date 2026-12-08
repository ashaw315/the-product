import { test } from "node:test";
import assert from "node:assert/strict";

import { featuresToDrop } from "../loop/design.mjs";

test("the fallback sets back only the features on the pages still out of balance", () => {
  const t = (id, route, files, kind = "feature") => ({ id, kind, route, files });
  const tickets = [
    t("PM-2-1", "/guide", ["app/guide/page.tsx", "tests/guide.test.tsx"]),
    t("PM-2-2", "/pricing", ["app/pricing/page.tsx"]),
    t("PM-2-3", "/pricing/compare", ["app/pricing/compare/page.tsx", "app/_components/Table.tsx"]),
    t("PM-2-4", "/team", ["app/team/page.tsx", "app/_components/Table.tsx"]),
    t("PM-2-10", "/", ["app/page.tsx"]),
    t("PM-2-11", "/", ["app/page.tsx"], "update"),
  ];
  assert.deepEqual(featuresToDrop(tickets, ["/guide"]), ["PM-2-1"]);
  // A feature that shares a file with a flagged one goes back with it.
  assert.deepEqual(featuresToDrop(tickets, ["/team"]), ["PM-2-3", "PM-2-4"]);
  // The update is never one of them; it is laid back on top.
  assert.deepEqual(featuresToDrop(tickets, ["/"]), ["PM-2-10"]);
  // A flagged page with no feature on it sets nothing back.
  assert.deepEqual(featuresToDrop(tickets, ["/press"]), []);
});
