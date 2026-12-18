import { test } from "node:test";
import assert from "node:assert/strict";
import { postIds } from "../loop/unpost.mjs";

test("post ids are digits, split on commas or spaces, each once", () => {
  assert.deepEqual(postIds(["1, 2", "3 2"]), ["1", "2", "3"]);
  assert.deepEqual(postIds([""]), []);
  assert.throws(() => postIds(["12; rm"]), /Not a post id/);
});
