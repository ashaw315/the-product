import { test } from "node:test";
import assert from "node:assert/strict";
import { blockedDomains, liveModel, searchTool, usesBlocked } from "../lib/model.mjs";

const text = (t) => ({ type: "text", text: t });
const results = (...urls) => ({ type: "web_search_tool_result", content: urls.map((url) => ({ url })) });

// A client that answers each request with the next reply, or throws it.
function fakeClient(...replies) {
  const requests = [];
  const create = async (request) => {
    requests.push(request);
    const reply = replies.shift();
    if (reply instanceof Error) throw reply;
    return { stop_reason: "end_turn", usage: {}, ...reply };
  };
  return { requests, messages: { create } };
}

async function withList(list, run) {
  const before = process.env.SEARCH_BLOCKED_DOMAINS;
  if (list === undefined) delete process.env.SEARCH_BLOCKED_DOMAINS;
  else process.env.SEARCH_BLOCKED_DOMAINS = list;
  try {
    return await run();
  } finally {
    if (before === undefined) delete process.env.SEARCH_BLOCKED_DOMAINS;
    else process.env.SEARCH_BLOCKED_DOMAINS = before;
  }
}

const ask = { task: "study", system: "s", content: "c", search: 3 };

test("the list is read as domains, however it was pasted", () => {
  assert.deepEqual(blockedDomains("one.example\ntwo.example"), ["one.example", "two.example"]);
  assert.deepEqual(blockedDomains(" https://www.One.example/work?a=1, one.example ,\r\nhttp://sub.two.example:443\n"), ["one.example", "sub.two.example"]);
  assert.deepEqual(searchTool(3, ["one.example"]).blocked_domains, ["one.example"]);
});

test("no list, or a broken one, means no search, and the error never shows the list", () => {
  for (const empty of ["", " \n , "]) assert.throws(() => blockedDomains(empty), /is not set/);
  for (const broken of ["localhost", "*.one.example", "one.example two", "оne.example"]) {
    assert.throws(() => blockedDomains(broken), (e) => /is not a domain/.test(e.message) && !e.message.includes(broken));
  }
});

test("a search without the list is never sent, and calls that don't search don't need it", async () => {
  await withList(undefined, async () => {
    const client = fakeClient({ content: [text("fine")] });
    const model = await liveModel({ model: "m", fallback: "f", client });
    await assert.rejects(model.call(ask), /web search is off/);
    assert.equal(client.requests.length, 0);
    assert.equal(await model.call({ ...ask, search: 0 }), "fine");
    assert.equal(client.requests[0].tools, undefined);
  });
});

test("every request that searches carries the list: the first, the fallback's and a resumed one", async () => {
  await withList("one.example", async () => {
    const overloaded = Object.assign(new Error("overloaded"), { status: 529 });
    const client = fakeClient(
      overloaded,
      { stop_reason: "pause_turn", content: [results("https://a.example/")] },
      { content: [text("A study.")] },
    );
    const model = await liveModel({ model: "m", fallback: "f", client });
    assert.deepEqual(await model.call(ask), { text: "A study.", sources: ["https://a.example/"] });
    assert.deepEqual(client.requests.map((r) => r.model), ["m", "f", "f"]);
    for (const r of client.requests) assert.deepEqual(r.tools, [searchTool(3, ["one.example"])]);
  });
});

test("an answer that drew on a listed domain is discarded", async () => {
  await withList("one.example", async () => {
    for (const content of [
      [results("https://a.example/", "https://WWW.one.example/work"), text("A study.")],
      [results("https://a.example/"), text("As One.example says, a study.")],
    ]) {
      const model = await liveModel({ model: "m", fallback: "f", client: fakeClient({ content }) });
      await assert.rejects(model.call(ask), (e) => /discarded/.test(e.message) && !/one\.example/i.test(e.message));
    }
  });
  assert.equal(usesBlocked({ text: "A study.", sources: ["https://none.example/", "https://notone.example/"] }, ["one.example"]), false);
});
