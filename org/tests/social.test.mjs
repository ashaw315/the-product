import { test } from "node:test";
import assert from "node:assert/strict";
import { checkCaption, postText, writePost, SOCIAL_MODEL } from "../lib/social.mjs";
import { socialSystem, socialMessage } from "../lib/prompts/social.mjs";
import { rehearsalModel } from "../lib/model.mjs";
import { LINE } from "../lib/line.mjs";

const ctx = {
  sprintNumber: 3,
  title: "Onboarding",
  line: LINE,
  features: ["Welcome flow", "Guided tour"],
  route: "/welcome",
  previousTitle: "Insights",
};
const site = "https://the-product-red.vercel.app";

test("the copywriter writes on the build model", () => {
  assert.equal(SOCIAL_MODEL, "claude-haiku-5-5");
});

test("a calm, plain caption is accepted", () => {
  assert.deepEqual(checkCaption({ caption: "New this week: a welcome flow that shows you around. It is ready when you are." }), []);
});

test("a caption is refused for figures, addresses, hashtags, emoji, exclamation marks and off-voice words", () => {
  const cases = [
    "Three new pages, up 40 percent.",
    "See it at the-product.com today.",
    "New this week #product",
    "Something new 🚀",
    "It is here!",
    "A page that is a bit of a joke.",
  ];
  for (const caption of cases) assert.ok(checkCaption({ caption }).length, caption);
});

test("a long caption is refused", () => {
  const caption = Array.from({ length: 70 }, () => "word").join(" ") + ".";
  assert.ok(checkCaption({ caption }).some((p) => /words/.test(p)));
});

test("the post is the caption, then the page's address", () => {
  assert.equal(postText("New this week.", { site, route: "/welcome" }), "New this week.\n\nthe-product-red.vercel.app/welcome");
  assert.equal(postText("New this week.", { site, route: "/" }), "New this week.\n\nthe-product-red.vercel.app");
});

test("the rehearsal copywriter's post passes its own checks and fits Threads", async () => {
  const written = await writePost({ model: rehearsalModel(), ctx, site, log: () => {} });
  assert.ok(written, "a post was written");
  assert.match(written.text, /welcome flow/);
  assert.match(written.text, /the-product-red\.vercel\.app\/welcome$/);
  assert.ok(written.text.length <= 480, `${written.text.length} characters`);
  assert.equal(written.usd, 0);
});

test("a refused caption is sent back once with the reasons, then accepted", async () => {
  const seen = [];
  const answers = [{ caption: "Big news!" }, { caption: "New this week: a welcome flow." }];
  const model = { usage: { usd: 0.001 }, call: async ({ content }) => (seen.push(content), answers.shift()) };
  const written = await writePost({ model, ctx, site, log: () => {} });
  assert.equal(seen.length, 2);
  assert.match(seen[1], /exclamation mark/);
  assert.equal(written.text, "New this week: a welcome flow.\n\nthe-product-red.vercel.app/welcome");
  assert.equal(written.usd, 0.001);
});

test("when the copywriter fails, there is no post and the release note stands in", async () => {
  const logs = [];
  const refused = { call: async () => ({ caption: "Wow!" }) };
  assert.equal(await writePost({ model: refused, ctx, site, log: (l) => logs.push(l) }), null);
  const down = { call: async () => { throw new Error("overloaded"); } };
  assert.equal(await writePost({ model: down, ctx, site, log: (l) => logs.push(l) }), null);
  assert.equal(logs.length, 2);
  assert.ok(logs.every((l) => /release note/.test(l)));
});

test("the prompt casts the copywriter as Brand's, and names what shipped", () => {
  const system = socialSystem();
  assert.match(system, /Brand's social copywriter/);
  assert.doesNotMatch(system, /\b(parody|satire|joke|absurd)\b/i);
  const message = socialMessage(ctx);
  assert.match(message, /Welcome flow/);
  assert.match(message, /Last week's sprint: Insights/);
});
