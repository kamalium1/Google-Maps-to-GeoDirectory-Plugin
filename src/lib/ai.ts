// Server-only AI helpers built on z-ai-web-dev-sdk.
// Imported exclusively by API routes — NEVER use in client components.

import fs from "fs/promises";
import os from "os";
import path from "path";
import ZAI from "z-ai-web-dev-sdk";
import type { Place, ChatMessage } from "./types";

/**
 * The SDK loads a `.z-ai-config` JSON file from cwd → home → /etc.
 * That works locally but fails on serverless (read-only FS), so we support
 * bootstrapping the config from ZAI_* environment variables at runtime.
 */
const ENV_CONFIG = {
  baseUrl: process.env.ZAI_BASE_URL,
  apiKey: process.env.ZAI_API_KEY,
  chatId: process.env.ZAI_CHAT_ID,
  userId: process.env.ZAI_USER_ID,
  token: process.env.ZAI_TOKEN,
};

/** Typed error raised when the AI service is not (or badly) configured.
 *  API routes translate this into a 503 with an actionable message. */
export class AIConfigError extends Error {
  code = "AI_NOT_CONFIGURED";
  constructor(message: string) {
    super(message);
    this.name = "AIConfigError";
  }
}

export const AI_NOT_CONFIGURED_HINT =
  "AI features are not configured on this deployment. Set the ZAI_BASE_URL and ZAI_API_KEY environment variables (see the 'Deploying to Vercel' section of the README), or create a .z-ai-config file for local development.";

/** Write a `.z-ai-config` file from env vars to a location the SDK can find.
 *  Tries: home dir → cwd → /tmp (+ chdir, for serverless). Returns false when
 *  env vars are missing or no writable location exists. */
async function writeEnvConfigFile(): Promise<boolean> {
  if (!ENV_CONFIG.baseUrl || !ENV_CONFIG.apiKey) return false;
  const config: Record<string, string> = {
    baseUrl: ENV_CONFIG.baseUrl,
    apiKey: ENV_CONFIG.apiKey,
  };
  if (ENV_CONFIG.chatId) config.chatId = ENV_CONFIG.chatId;
  if (ENV_CONFIG.userId) config.userId = ENV_CONFIG.userId;
  if (ENV_CONFIG.token) config.token = ENV_CONFIG.token;
  const json = JSON.stringify(config);

  const homeCandidate = path.join(os.homedir(), ".z-ai-config");
  const cwdCandidate = path.join(process.cwd(), ".z-ai-config");
  const tmpCandidate = path.join("/tmp", ".z-ai-config");

  for (const candidate of [homeCandidate, cwdCandidate]) {
    try {
      await fs.writeFile(candidate, json, "utf8");
      return true;
    } catch {
      // Read-only or missing dir — try the next location.
    }
  }
  // Serverless fallback: /tmp is the only writable path, and the SDK checks
  // process.cwd() first — so write there and chdir to /tmp.
  try {
    await fs.writeFile(tmpCandidate, json, "utf8");
    process.chdir("/tmp");
    return true;
  } catch {
    return false;
  }
}

let _zai: Awaited<ReturnType<typeof ZAI.create>> | null = null;

export async function getZAI() {
  if (_zai) return _zai;
  try {
    _zai = await ZAI.create();
  } catch {
    // No usable config file found — try bootstrapping one from env vars.
    const bootstrapped = await writeEnvConfigFile();
    if (!bootstrapped) {
      throw new AIConfigError(AI_NOT_CONFIGURED_HINT);
    }
    try {
      _zai = await ZAI.create();
    } catch (err) {
      throw new AIConfigError(
        `AI service configuration failed: ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  }
  if (!_zai) {
    throw new AIConfigError(AI_NOT_CONFIGURED_HINT);
  }
  return _zai;
}

/** Build a compact JSON summary of the current places for use as LLM context. */
export function placesToContext(places: Place[], limit = 60): string {
  const sample = places.slice(0, limit).map((p) => ({
    name: p.title,
    city: p.city,
    region: p.region,
    rating: p.rating,
    reviews: p.reviewsCount,
    categories: p.categories,
    tags: p.tags,
  }));
  return JSON.stringify(
    {
      total: places.length,
      shown: sample.length,
      regions: [...new Set(places.map((p) => p.region).filter(Boolean))],
      sample,
    },
    null,
    1
  );
}

const SYSTEM_PROMPT = `You are "Diriya", the AI assistant inside a web app that scrapes Google Maps places and converts them into a WordPress GeoDirectory CSV import file.
The app is themed around mosques / Islamic places (emerald & teal design) but works for any place type (restaurants, cafes, clinics, etc.).
Be concise, practical, and friendly. When asked about the data, reason only from the provided JSON context. Suggest concrete next steps (filter, edit, export). Keep answers under ~180 words unless the user asks for detail.`;

/** Shared chat message builder: system prompts + filtered history. */
function buildChatMessages(
  history: ChatMessage[],
  places: Place[]
): { role: "system" | "user" | "assistant"; content: string }[] {
  const context = placesToContext(places);
  return [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "system",
      content: `Current working dataset (JSON context):\n${context}`,
    },
    ...history
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
  ];
}

/** Non-streaming chat completion. Returns assistant text. */
export async function aiChat(
  history: ChatMessage[],
  places: Place[]
): Promise<string> {
  const zai = await getZAI();

  const res = await zai.chat.completions.create({
    messages: buildChatMessages(history, places),
    temperature: 0.5,
    max_tokens: 600,
  });
  return res.choices?.[0]?.message?.content ?? "";
}

/**
 * Streaming chat completion. Returns the upstream SSE ReadableStream
 * (OpenAI-style `data:` frames carrying choices[0].delta.content).
 * If the upstream ignores `stream: true` and answers plain JSON, the JSON
 * reply is wrapped into a synthesized single-frame stream so callers only
 * ever have to deal with one shape.
 */
export async function aiChatStream(
  history: ChatMessage[],
  places: Place[]
): Promise<ReadableStream<Uint8Array>> {
  const zai = await getZAI();

  const res: unknown = await zai.chat.completions.create({
    messages: buildChatMessages(history, places),
    temperature: 0.5,
    max_tokens: 600,
    stream: true,
  });

  if (
    typeof res === "object" &&
    res !== null &&
    typeof (res as ReadableStream<Uint8Array>).getReader === "function"
  ) {
    return res as ReadableStream<Uint8Array>;
  }

  // Non-streaming JSON fallback — wrap it as one delta frame + [DONE].
  const json = res as { choices?: { message?: { content?: string } }[] };
  const text = json?.choices?.[0]?.message?.content ?? "";
  const encoder = new TextEncoder();
  const payload =
    `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n` +
    "data: [DONE]\n\n";
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(payload));
      controller.close();
    },
  });
}

/** Generate a rich, marketing-friendly description for a single place. */
export async function aiDescribePlace(place: Place): Promise<string> {
  const zai = await getZAI();
  const facts = [
    `Name: ${place.title}`,
    place.city ? `City: ${place.city}` : null,
    place.region ? `Region: ${place.region}` : null,
    place.country ? `Country: ${place.country}` : null,
    place.address ? `Address: ${place.address}` : null,
    place.phone ? `Phone: ${place.phone}` : null,
    place.website ? `Website: ${place.website}` : null,
    typeof place.rating === "number" ? `Rating: ${place.rating}/5` : null,
    place.reviewsCount ? `Reviews: ${place.reviewsCount}` : null,
    place.categories?.length ? `Categories: ${place.categories.join(", ")}` : null,
    place.tags?.length ? `Tags: ${place.tags.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await zai.chat.completions.create({
    messages: [
      {
        role: "system",
        content:
          "You write engaging, accurate place descriptions for a directory website. Write 2-3 warm sentences (60-90 words). Do not invent facts not implied by the data; if data is thin, keep it general and welcoming. No headings, no markdown, just the prose.",
      },
      {
        role: "user",
        content: `Write a directory description based on these facts:\n${facts}`,
      },
    ],
    temperature: 0.7,
    max_tokens: 220,
  });
  return (res.choices?.[0]?.message?.content ?? "").trim();
}

/** Assign a single best-fit category label to each place. */
export async function aiCategorizePlaces(
  places: Place[]
): Promise<Record<string, string>> {
  const zai = await getZAI();
  if (places.length === 0) return {};

  const list = places
    .map((p, i) => `${i + 1}. ${p.title} | ${p.categories?.join(", ") ?? ""} | ${p.city ?? ""}`)
    .join("\n");

  const res = await zai.chat.completions.create({
    messages: [
      {
        role: "system",
        content:
          "You normalize place categories. For each place pick ONE concise category label from common directory categories (e.g. Mosque, Islamic Centre, Restaurant, Cafe, Clinic, School, Shop, Attraction, Hotel, Service). Reply ONLY with a JSON object mapping the 1-based index (as a string key) to the chosen label. No prose.",
      },
      {
        role: "user",
        content: `Places:\n${list}\n\nReturn JSON like {"1":"Mosque","2":"Islamic Centre"}`,
      },
    ],
    temperature: 0.2,
    max_tokens: 500,
  });

  const raw = (res.choices?.[0]?.message?.content ?? "").trim();
  // extract first {...} block
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return {};
  try {
    const parsed = JSON.parse(match[0]) as Record<string, string>;
    const out: Record<string, string> = {};
    places.forEach((p, i) => {
      const label = parsed[String(i + 1)];
      if (label) out[p.id] = label.trim();
    });
    return out;
  } catch {
    return {};
  }
}
