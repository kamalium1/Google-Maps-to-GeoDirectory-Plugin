import { getZAI, AIConfigError } from "@/lib/ai";
import type { Place } from "@/lib/types";

// Web search + LLM summary can take a while — allow up to 60s on Vercel.
export const maxDuration = 60;

interface SearchResultItem {
  url?: string;
  name?: string;
  snippet?: string;
  host_name?: string;
  date?: string;
}

export async function POST(req: Request) {
  let body: { place?: Place };
  try {
    body = (await req.json()) as { place?: Place };
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const place = body.place;
  if (!place || typeof place !== "object" || !place.title) {
    return Response.json(
      { error: "place is required and must include a title." },
      { status: 400 }
    );
  }

  const category = place.categories?.[0] ?? "";
  const query = [place.title, place.city, category]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (!query) {
    return Response.json(
      { error: "Could not build a search query from this place." },
      { status: 400 }
    );
  }

  try {
    const zai = await getZAI();

    const results = (await zai.functions.invoke("web_search", {
      query,
      num: 8,
    })) as SearchResultItem[];

    const safeResults = Array.isArray(results) ? results : [];

    // Limit and shape sources for the client.
    const sources = safeResults.slice(0, 6).map((r) => ({
      url: r.url ?? "",
      name: r.name ?? "",
      snippet: r.snippet ?? "",
    }));

    // Build an LLM-synthesized summary from the snippets.
    let info = "";
    if (sources.length > 0) {
      const context = sources
        .map((s, i) => `${i + 1}. ${s.name}\n${s.snippet}`)
        .join("\n\n");

      try {
        const completion = await zai.chat.completions.create({
          messages: [
            {
              role: "system",
              content:
                "Summarize web search results about this place in 2-3 sentences. Be factual. Do not invent facts. Do not use markdown or headings.",
            },
            {
              role: "user",
              content: `Place: ${place.title}${
                place.city ? `, ${place.city}` : ""
              }${place.country ? `, ${place.country}` : ""}\n\nSearch results:\n${context}`,
            },
          ],
          temperature: 0.4,
          max_tokens: 200,
        });
        info = (completion.choices?.[0]?.message?.content ?? "").trim();
      } catch {
        // Fallback: concatenate snippets if the LLM call fails.
        info = sources
          .map((s) => s.snippet)
          .filter(Boolean)
          .join(" ")
          .slice(0, 500);
      }
    }

    if (!info) {
      info = `No detailed web information was found for ${place.title}.`;
    }

    return Response.json({ info, sources });
  } catch (err) {
    if (err instanceof AIConfigError) {
      return Response.json(
        { error: err.message, code: "AI_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    const error = err instanceof Error ? err.message : String(err);
    return Response.json({ error }, { status: 500 });
  }
}
