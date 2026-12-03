import { aiDescribePlace, AIConfigError } from "@/lib/ai";
import type { Place } from "@/lib/types";

// LLM completions can take a while — allow up to 60s on Vercel.
export const maxDuration = 60;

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

  try {
    const description = await aiDescribePlace(place);
    return Response.json({ description });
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
