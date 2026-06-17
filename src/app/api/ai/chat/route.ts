import { aiChat } from "@/lib/ai";
import type { ChatMessage, Place } from "@/lib/types";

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
    const error = err instanceof Error ? err.message : String(err);
    return Response.json({ error }, { status: 500 });
  }
}
