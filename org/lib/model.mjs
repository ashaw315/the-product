// The model behind the planning calls.
//
// liveModel() calls the Claude API (Claude Haiku 5.5 unless PLAN_MODEL says
// otherwise). When that model is unavailable or overloaded, the call is made
// once more with the fallback model (FALLBACK_MODEL). rehearsalModel() answers the same calls from the sprint's own
// context, deterministically and without the API, so the whole job can be run
// end to end against a test database at no cost.

import { rehearse } from "./rehearsal.mjs";
import { callCost } from "./spend.mjs";

export const DEFAULT_MODEL = "claude-haiku-5-5";
export const DEFAULT_FALLBACK_MODEL = "claude-haiku-4-5";

// Worth one more try on the fallback model: the model is missing, rate-limited,
// overloaded or the API failed. Anything else (a bad request, a refusal) is not.
export const shouldFallBack = (error) => [404, 429, 500, 502, 503, 529].includes(error?.status);

// Every call is { task, ctx, system, content, schema?, maxTokens? }.
// task is "research", "plan" or "review". With a schema the answer is the
// parsed JSON object; without one it is plain text.
export async function liveModel({
  model = process.env.PLAN_MODEL || DEFAULT_MODEL,
  fallback = process.env.FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL,
} = {}) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  // usd: what the calls cost, at each model's own rate (lib/spend.mjs).
  const usage = { input_tokens: 0, output_tokens: 0, calls: 0, fallbacks: 0, usd: 0 };

  async function call({ task, system, content, schema, maxTokens = 16000 }) {
    const request = (m) =>
      client.messages.create({
        model: m,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content }],
        output_config: schema
          ? { effort: "medium", format: { type: "json_schema", schema } }
          : { effort: "low" },
      });
    let response;
    let used = model;
    try {
      response = await request(model);
    } catch (error) {
      if (!fallback || fallback === model || !shouldFallBack(error)) throw error;
      console.log(`The ${task} call fell back to ${fallback} (${error.status}).`);
      usage.fallbacks += 1;
      used = fallback;
      response = await request(fallback);
    }
    usage.calls += 1;
    usage.input_tokens += response.usage?.input_tokens ?? 0;
    usage.output_tokens += response.usage?.output_tokens ?? 0;
    usage.usd += callCost(used, response.usage);

    if (response.stop_reason === "refusal") throw new Error(`The ${task} call was declined by the model.`);
    if (response.stop_reason === "max_tokens") throw new Error(`The ${task} call ran out of room before finishing.`);
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("")
      .trim();
    if (!schema) return text;
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`The ${task} call returned an answer that is not valid JSON.`);
    }
  }

  return { name: model, call, usage };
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
