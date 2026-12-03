import { aiChat, AIConfigError } from "@/lib/ai";
import type { ChatMessage, Place } from "@/lib/types";

// LLM completions can take a while — allow up to 60s on Vercel.
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { messages?: ChatMessage[]; places?: Place[] };
  try {
    body = (await req.json()) as {
      messages?: ChatMessage[];
      places?: Place[];
    };
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const places = Array.isArray(body.places) ? body.places : [];

  if (messages.length === 0) {
    return Response.json(
      { error: "messages must be a non-empty array." },
      { status: 400 }
    );
  }

  try {
    const reply = await aiChat(messages, places);
    return Response.json({ reply });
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
