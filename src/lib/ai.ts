// Server-only AI helpers built on z-ai-web-dev-sdk.
// Imported exclusively by API routes — NEVER use in client components.

import fs from "fs/promises";
import os from "os";
import path from "path";
import ZAI from "z-ai-web-dev-sdk";
import type { AIHealthReport, Place, ChatMessage } from "./types";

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

/**
 * Optional model override (ZAI_MODEL), sent with every chat request.
 * Not needed on the Z.ai endpoint (auto-selects a model — verified), but
 * REQUIRED on OpenAI-compatible endpoints such as
 * https://api.z.ai/api/paas/v4, which reject requests without `model`.
 */
const CHAT_MODEL = process.env.ZAI_MODEL || undefined;

/** Inject the model override into chat request params when configured. */
function chatParams<T extends object>(params: T): T {
  return CHAT_MODEL ? { ...params, model: CHAT_MODEL } : params;
}

/** Set to true when the SDK config was bootstrapped from env vars — lets the
 *  health check report the *effective* config source accurately. */
let bootstrappedFromEnv = false;

/**
 * Extract the assistant reply from a chat completion JSON body.
 * Some Z.ai gateways report failures inside a HTTP-200 envelope, e.g.
 * `{"error":"missing X-Token header"}` — surface those as real errors
 * instead of silently degrading into an empty reply.
 */
function extractChatContent(json: unknown): string {
  const obj = json as {
    choices?: { message?: { content?: unknown } }[];
    error?: unknown;
    message?: unknown;
  };
  const content = obj?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;

  const err = obj?.error;
  if (typeof err === "string" && err) {
    throw new Error(`The AI API returned an error: ${err}`);
  }
  if (err && typeof err === "object") {
    const m = (err as { message?: unknown }).message;
    if (typeof m === "string" && m) {
      throw new Error(`The AI API returned an error: ${m}`);
    }
  }
  if (typeof obj?.message === "string" && obj.message && !obj?.choices) {
    throw new Error(`The AI API returned an error: ${obj.message}`);
  }
  return "";
}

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
  "AI features are not configured on this deployment. Set the ZAI_BASE_URL, ZAI_API_KEY and ZAI_TOKEN environment variables (see the 'Deploying to Vercel' section of the README — all three values are in your .z-ai-config file), or create a .z-ai-config file for local development.";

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
    bootstrappedFromEnv = true;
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

  const res = await zai.chat.completions.create(
    chatParams({
      messages: buildChatMessages(history, places),
      temperature: 0.5,
      max_tokens: 600,
    })
  );
  return extractChatContent(res);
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

  const res: unknown = await zai.chat.completions.create(
    chatParams({
      messages: buildChatMessages(history, places),
      temperature: 0.5,
      max_tokens: 600,
      stream: true,
    })
  );

  if (
    typeof res === "object" &&
    res !== null &&
    typeof (res as ReadableStream<Uint8Array>).getReader === "function"
  ) {
    return res as ReadableStream<Uint8Array>;
  }

  // Non-streaming JSON — may be a genuine completion or an error envelope
  // ("missing X-Token header" etc. wrapped in HTTP 200); extractChatContent
  // throws for the latter so callers see the real reason.
  const text = extractChatContent(res);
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

  const res = await zai.chat.completions.create(
    chatParams({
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
    })
  );
  return extractChatContent(res).trim();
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

  const res = await zai.chat.completions.create(
    chatParams({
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
    })
  );

  const raw = extractChatContent(res).trim();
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

/* ------------------------------------------------------------------ */
/*  Health check / self-diagnostics                                    */
/* ------------------------------------------------------------------ */

/** Read the .z-ai-config file the SDK would find (without initializing). */
async function peekConfigFile(): Promise<Record<string, unknown> | null> {
  const candidates = [
    path.join(process.cwd(), ".z-ai-config"),
    path.join(os.homedir(), ".z-ai-config"),
    "/etc/.z-ai-config",
  ];
  for (const p of candidates) {
    try {
      const raw = await fs.readFile(p, "utf8");
      const cfg = JSON.parse(raw) as Record<string, unknown>;
      if (typeof cfg.baseUrl === "string" && typeof cfg.apiKey === "string") {
        return cfg;
      }
    } catch {
      // missing or invalid — try the next location
    }
  }
  return null;
}

/** Map an upstream error message to a concrete setup hint (or null). */
function hintForError(message: string): string | null {
  const m = message.toLowerCase();
  if (m.includes("x-token")) {
    return 'Set the ZAI_TOKEN environment variable. The Z.ai API rejects requests without the session token ("missing X-Token header"). Copy it, together with ZAI_API_KEY and ZAI_BASE_URL, from the .z-ai-config file in your Z.ai Code environment (run: cat ~/.z-ai-config or cat /etc/.z-ai-config).';
  }
  if (m.includes("x-chat-id")) {
    return "Set the ZAI_CHAT_ID environment variable (copy the chatId value from your .z-ai-config file).";
  }
  if (
    m.includes("model") &&
    (m.includes("required") || m.includes("missing") || m.includes("empty"))
  ) {
    return 'Your endpoint requires an explicit model. Set ZAI_MODEL (e.g. "glm-4.6") — needed for OpenAI-compatible endpoints such as https://api.z.ai/api/paas/v4, not needed on the Z.ai endpoint.';
  }
  if (
    m.includes("401") ||
    m.includes("403") ||
    m.includes("unauthorized") ||
    m.includes("forbidden")
  ) {
    return "Authentication failed — double-check the ZAI_API_KEY and ZAI_TOKEN values in your Vercel environment variables (no extra quotes or whitespace), then redeploy.";
  }
  if (m.includes("404") || m.includes("not found")) {
    return "The chat endpoint was not found — check ZAI_BASE_URL: it must match the baseUrl value in your .z-ai-config file (no stray trailing slash or extra path).";
  }
  if (
    m.includes("enotfound") ||
    m.includes("getaddrinfo") ||
    m.includes("fetch failed") ||
    m.includes("econnrefused")
  ) {
    return "Could not reach the AI endpoint — verify ZAI_BASE_URL (host and /v1-style prefix) and that the host is reachable from your deployment.";
  }
  return null;
}

/**
 * AI service self-check: reports which config values are present (booleans
 * only — never secret values), makes a tiny live chat request, and returns
 * actionable hints for the most common failure modes.
 */
export async function getAIHealth(): Promise<AIHealthReport> {
  const envBase = !!ENV_CONFIG.baseUrl && !!ENV_CONFIG.apiKey;
  const fileCfg = await peekConfigFile();

  // Effective source: env bootstrap wins once we wrote the file from env
  // vars; a pre-existing file wins when the SDK found one directly.
  let source: "env" | "file" | "none";
  let eff: Record<string, unknown> | null;
  if (bootstrappedFromEnv && envBase) {
    source = "env";
    eff = ENV_CONFIG as unknown as Record<string, unknown>;
  } else if (fileCfg) {
    source = "file";
    eff = fileCfg;
  } else if (envBase) {
    source = "env";
    eff = ENV_CONFIG as unknown as Record<string, unknown>;
  } else {
    source = "none";
    eff = null;
  }

  const isStr = (v: unknown) => typeof v === "string" && v.length > 0;
  const report: AIHealthReport = {
    ok: false,
    source,
    configured: {
      baseUrl: isStr(eff?.baseUrl),
      apiKey: isStr(eff?.apiKey),
      token: isStr(eff?.token),
      chatId: isStr(eff?.chatId),
      userId: isStr(eff?.userId),
      model: isStr(CHAT_MODEL),
    },
    blobConfigured: !!process.env.BLOB_READ_WRITE_TOKEN,
    test: { ok: false, latencyMs: 0 },
    hints: [],
  };

  if (source === "none") {
    report.test.error = AI_NOT_CONFIGURED_HINT;
    report.hints.push(
      "Set ZAI_BASE_URL, ZAI_API_KEY and ZAI_TOKEN in your Vercel project's environment variables (all three values are in the .z-ai-config file of your Z.ai Code environment), then redeploy."
    );
    return report;
  }

  const started = Date.now();
  try {
    const zai = await getZAI();
    const res = await zai.chat.completions.create(
      chatParams({
        messages: [{ role: "user", content: "Reply with the single word: OK" }],
        max_tokens: 8,
        temperature: 0,
      })
    );
    const reply = extractChatContent(res);
    report.test = {
      ok: true,
      latencyMs: Date.now() - started,
      reply: reply.slice(0, 80),
    };
    report.ok = true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    report.test = {
      ok: false,
      latencyMs: Date.now() - started,
      error: message.slice(0, 500),
    };
    const hint = hintForError(message);
    if (hint) report.hints.push(hint);
    if (source === "env" && !ENV_CONFIG.token && !hint) {
      report.hints.push(
        "Your env-based config has no ZAI_TOKEN. The Z.ai API usually requires it — copy the token value from your .z-ai-config file and add it to your Vercel environment variables, then redeploy."
      );
    }
  }
  return report;
}
