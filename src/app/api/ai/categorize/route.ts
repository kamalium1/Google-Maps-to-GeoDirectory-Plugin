import { aiCategorizePlaces, AIConfigError } from "@/lib/ai";
import type { Place } from "@/lib/types";

// LLM completions can take a while — allow up to 60s on Vercel.
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { places?: Place[] };
  try {
    body = (await req.json()) as { places?: Place[] };
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const places = Array.isArray(body.places) ? body.places : [];
  if (places.length === 0) {
    return Response.json(
      { error: "places must be a non-empty array." },
      { status: 400 }
    );
  }

  try {
    const mapping = await aiCategorizePlaces(places);
    return Response.json({ mapping });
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
