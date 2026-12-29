// The model behind the planning calls.
//
// liveModel() calls the Claude API (Claude Haiku 5.5 unless PLAN_MODEL says
// otherwise). When that model is unavailable, overloaded or declines a call,
// the call is made once more with the fallback model (FALLBACK_MODEL).
// paceModel() is liveModel() for a sprint: on the planning model while the run
// is on pace, on PACE_MODEL when it is ahead (lib/spend.mjs). rehearsalModel() answers the same calls from the sprint's own
// context, deterministically and without the API, so the whole job can be run
// end to end against a test database at no cost.

import { rehearse } from "./rehearsal.mjs";
import { aheadOfPace, callCost, dollars, PACE_MODEL, paceFor, spentSoFar } from "./spend.mjs";
import { LAST_SPRINT } from "../loop/calendar.mjs";

export const DEFAULT_MODEL = "claude-haiku-5-5";
export const DEFAULT_FALLBACK_MODEL = "claude-haiku-4-5";

// Worth one more try on the fallback model: the model is missing, rate-limited,
// overloaded or the API failed. Anything else (a bad request, a refusal) is not.
export const shouldFallBack = (error) => [404, 429, 500, 502, 503, 529].includes(error?.status);

// The web search tool. This version runs on both the model and its fallback.
// Every search leaves out the listed domains, and all their subdomains.
export const searchTool = (maxUses, blocked) => ({
  type: "web_search_20250305",
  name: "web_search",
  max_uses: maxUses,
  blocked_domains: blocked,
});

// The domains every search leaves out, from the SEARCH_BLOCKED_DOMAINS secret
// (one per line or comma-separated). The list is never printed or kept in the
// repository. An address pasted whole is cut to its domain. Without a usable
// list there is no search: the call fails before anything is sent.
export function blockedDomains(secret = process.env.SEARCH_BLOCKED_DOMAINS) {
  const domains = (secret || "")
    .split(/[\s,]+/)
    .map((d) => d.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/?#:].*$/, "").replace(/\.$/, ""))
    .filter(Boolean);
  if (!domains.length) throw new Error("web search is off: the SEARCH_BLOCKED_DOMAINS secret is not set");
  if (!domains.every((d) => /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(d))) {
    throw new Error("web search is off: an entry in the SEARCH_BLOCKED_DOMAINS secret is not a domain");
  }
  return [...new Set(domains)];
}

// Whether an answer drew on a listed domain: a page its searches returned, or
// the domain written in its text.
export function usesBlocked({ text, sources }, blocked) {
  const listed = (host) => blocked.some((d) => host === d || host.endsWith(`.${d}`));
  const hosts = sources.map((url) => (URL.canParse(url) ? new URL(url).hostname.toLowerCase().replace(/\.$/, "") : ""));
  return hosts.some(listed) || blocked.some((d) => text.toLowerCase().includes(d));
}

// A search can pause a long turn; it is resumed at most this many times.
export const MAX_RESUMES = 3;

// The addresses of the pages a response's searches returned, without repeats.
export function searchSources(content = []) {
  const urls = content
    .filter((block) => block.type === "web_search_tool_result" && Array.isArray(block.content))
    .flatMap((block) => block.content.map((r) => r.url).filter(Boolean));
  return [...new Set(urls)];
}

// Every call is { task, ctx, system, content, schema?, maxTokens?, search? }.
// task is "research", "plan" or "review", among others. With a schema the
// answer is the parsed JSON object; without one it is plain text. With search
// (the most web searches it may make; never with a schema), the call may look
// things up on the web, and the answer is { text, sources }: the text, and the
// addresses of the pages its searches returned. An answer that drew on a listed
// domain (blockedDomains) is discarded.
export async function liveModel({
  model = process.env.PLAN_MODEL || DEFAULT_MODEL,
  fallback = process.env.FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL,
  client = null,
} = {}) {
  if (!client) {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    client = new Anthropic();
  }
  // usd: what the calls cost, at each model's own rate (lib/spend.mjs).
  const usage = { input_tokens: 0, output_tokens: 0, calls: 0, fallbacks: 0, usd: 0 };

  async function call({ task, system, content, schema, maxTokens = 16000, search = 0 }) {
    if (schema && search) throw new Error(`The ${task} call cannot both search and answer in a schema.`);
    const blocked = search ? blockedDomains() : [];
    const send = (m, messages) =>
      client.messages.create({
        model: m,
        max_tokens: maxTokens,
        system,
        messages,
        ...(search ? { tools: [searchTool(search, blocked)] } : {}),
        output_config: schema
          ? { effort: "medium", format: { type: "json_schema", schema } }
          : { effort: "low" },
      });
    const count = (m, response) => {
      usage.calls += 1;
      usage.input_tokens += response.usage?.input_tokens ?? 0;
      usage.output_tokens += response.usage?.output_tokens ?? 0;
      usage.usd += callCost(m, response.usage);
    };
    // One turn on one model, resuming a search that paused it.
    const turn = async (m) => {
      const messages = [{ role: "user", content }];
      const blocks = [];
      let response = await send(m, messages);
      count(m, response);
      blocks.push(...response.content);
      for (let resumes = 0; response.stop_reason === "pause_turn" && resumes < MAX_RESUMES; resumes++) {
        messages.push({ role: "assistant", content: response.content });
        response = await send(m, messages);
        count(m, response);
        blocks.push(...response.content);
      }
      return { response, blocks };
    };

    const canFallBack = fallback && fallback !== model;
    let result;
    try {
      result = await turn(model);
    } catch (error) {
      if (!canFallBack || !shouldFallBack(error)) throw error;
      console.log(`The ${task} call fell back to ${fallback} (${error.status}).`);
      usage.fallbacks += 1;
      result = await turn(fallback);
    }
    if (result.response.stop_reason === "refusal" && canFallBack) {
      console.log(`The ${task} call was declined by ${model}; it fell back to ${fallback}.`);
      usage.fallbacks += 1;
      result = await turn(fallback);
    }
    const { response, blocks } = result;

    if (response.stop_reason === "refusal") throw new Error(`The ${task} call was declined by the model.`);
    if (response.stop_reason === "max_tokens") throw new Error(`The ${task} call ran out of room before finishing.`);
    if (response.stop_reason === "pause_turn") throw new Error(`The ${task} call was still searching after ${MAX_RESUMES} resumes.`);
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();
    if (search) {
      const answer = { text, sources: searchSources(blocks) };
      if (usesBlocked(answer, blocked)) throw new Error(`The ${task} call drew on a listed domain, so its answer was discarded.`);
      return answer;
    }
    if (!schema) return text;
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`The ${task} call returned an answer that is not valid JSON.`);
    }
  }

  return { name: model, call, usage };
}

// The planning model for a sprint, by the run's pace.
export async function paceModel(db, sprint, { log = console.log } = {}) {
  const planning = process.env.PLAN_MODEL || DEFAULT_MODEL;
  const spent = await spentSoFar(db);
  if (planning !== PACE_MODEL && aheadOfPace(sprint, spent, LAST_SPRINT)) {
    log(
      `The run has spent ${dollars(spent)}, ahead of its pace of ${dollars(paceFor(sprint, LAST_SPRINT))} ` +
        `for Sprint ${sprint}, so this sprint is planned on ${PACE_MODEL}.`,
    );
    return liveModel({ model: PACE_MODEL });
  }
  return liveModel({ model: planning });
}

export function rehearsalModel() {
  const usage = { input_tokens: 0, output_tokens: 0, calls: 0, usd: 0 };
  return {
    name: "rehearsal",
    usage,
    async call({ task, ctx }) {
      usage.calls += 1;
      return rehearse(task, ctx);
    },
  };
}
