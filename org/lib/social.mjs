// Brand's social copywriter: the post that goes out on the product's own
// Instagram and Threads accounts once each sprint ships. The copywriter writes
// the words; the post adds the address of the sprint's newest page. When the
// copywriter's words can't be accepted twice, or the model can't be reached,
// the post falls back to the plain release note, so a sprint is never held up
// by its post.

import { socialSystem, socialMessage } from "./prompts/social.mjs";

// The copywriter writes on the build model: a post costs a fraction of a cent.
export const SOCIAL_MODEL = "claude-haiku-5-5";

export const LIMITS = { words: 60, sentences: 4, characters: 420 };

const URL_LIKE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|app|io|co|ai|dev)\b)/i;
const EMAIL = /\S+@\S+\.\S+/;
const HANDLE = /(^|\s)[@#]\w/;
const EMOJI = /\p{Extended_Pictographic}/u;
// Words the company would never use about its own product.
const OFF_VOICE = /\b(jokes?|parod(y|ies)|satir(e|ical)|absurd(ity)?|iron(y|ic|ically)|memes?|pointless|lol)\b/i;

const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;
const sentences = (text) => (text.match(/[.!?](\s|$)/g) ?? []).length || 1;

export function socialSchema() {
  return {
    type: "object",
    properties: { caption: { type: "string" } },
    required: ["caption"],
    additionalProperties: false,
  };
}

// What keeps a caption from going out, as sentences the copywriter can act on.
export function checkCaption(answer) {
  const caption = String(answer?.caption ?? "").trim();
  if (!caption) return ["The caption is empty."];
  const problems = [];
  if (words(caption) > LIMITS.words) problems.push(`The caption has ${words(caption)} words; it may have at most ${LIMITS.words}.`);
  if (caption.length > LIMITS.characters) problems.push(`The caption has ${caption.length} characters; it may have at most ${LIMITS.characters}.`);
  if (sentences(caption) > LIMITS.sentences) problems.push(`The caption has ${sentences(caption)} sentences; it may have at most ${LIMITS.sentences}.`);
  if (/\d/.test(caption)) problems.push("The caption contains a figure. The post cites no numbers.");
  if (URL_LIKE.test(caption) || EMAIL.test(caption)) problems.push("The caption contains an address. The page's address is added for you.");
  if (HANDLE.test(caption)) problems.push("The caption contains a hashtag or a handle. The company uses neither.");
  if (EMOJI.test(caption)) problems.push("The caption contains an emoji. The company writes in words.");
  if (caption.includes("!")) problems.push("The caption contains an exclamation mark. The company's voice is calm.");
  if (OFF_VOICE.test(caption)) problems.push("The caption uses a word the company never uses about its product.");
  return problems;
}

// The post as it goes out: the caption, then the page's address.
export function postText(caption, { site, route }) {
  const address = `${site.replace(/^https?:\/\//, "").replace(/\/$/, "")}${route === "/" ? "" : route}`;
  return `${caption.trim()}\n\n${address}`;
}

// The copywriter's post for a sprint, or null when it could not be written.
//   ctx: { sprintNumber, title, line, features, route, previousTitle }
// Returns { text, usd } or null; logs why it fell back.
export async function writePost({ model, ctx, site, log = console.log }) {
  let problems = [];
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const feedback = problems.length
        ? `\n\nThe previous caption could not be accepted:\n${problems.map((p) => `- ${p}`).join("\n")}\nReturn a corrected caption.`
        : "";
      const answer = await model.call({
        task: "social",
        ctx,
        system: socialSystem(),
        content: socialMessage(ctx) + feedback,
        schema: socialSchema(),
        maxTokens: 1000,
      });
      problems = checkCaption(answer);
      if (!problems.length) return { text: postText(answer.caption, { site, route: ctx.route }), usd: model.usage?.usd ?? 0 };
    }
    log(`The copywriter's caption could not be accepted: ${problems.join(" ")} The post is the release note.`);
  } catch (error) {
    log(`The copywriter could not be reached (${error.message}). The post is the release note.`);
  }
  return null;
}
