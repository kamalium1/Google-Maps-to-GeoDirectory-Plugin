// Server-only AI helpers built on z-ai-web-dev-sdk.
// Imported exclusively by API routes — NEVER use in client components.

import ZAI from "z-ai-web-dev-sdk";
import type { Place, ChatMessage } from "./types";

let _zai: Awaited<ReturnType<typeof ZAI.create>> | null = null;

export async function getZAI() {
  if (!_zai) _zai = await ZAI.create();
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

/** Non-streaming chat completion. Returns assistant text. */
export async function aiChat(
  history: ChatMessage[],
  places: Place[]
): Promise<string> {
  const zai = await getZAI();
  const context = placesToContext(places);

  const messages: { role: "system" | "user" | "assistant"; content: string }[] =
    [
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

  const res = await zai.chat.completions.create({
    messages,
    temperature: 0.5,
    max_tokens: 600,
  });
  return res.choices?.[0]?.message?.content ?? "";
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
