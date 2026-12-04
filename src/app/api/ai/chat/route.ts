import { aiChat, aiChatStream, AIConfigError } from "@/lib/ai";
import type { ChatMessage, Place } from "@/lib/types";

// LLM completions can take a while — allow up to 60s on Vercel.
export const maxDuration = 60;

/**
 * Stream mode: re-emit the upstream completion as a normalized SSE protocol:
 *
 *   data: {"type":"delta","text":"…"}   (zero or more)
 *   data: {"type":"done"}               (exactly one, unless error/abort)
 *   data: {"type":"error","message":"…"}
 *
 * The upstream is OpenAI-style SSE (`data:` frames with
 * choices[0].delta.content); the parser is tolerant of plain-text chunks and
 * ignores unknown SSE fields. Client aborts (Stop button) cancel the upstream
 * reader so generation stops server-side too.
 */
function streamChatResponse(
  upstream: ReadableStream<Uint8Array>,
  signal: AbortSignal
): Response {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (frame: Record<string, unknown>) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(frame)}\n\n`)
          );
        } catch {
          closed = true; // client went away mid-stream
        }
      };
      const close = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // already closed/errored downstream — nothing to do
        }
      };

      const reader = upstream.getReader();
      const onAbort = () => {
        void reader.cancel().catch(() => {});
      };
      signal.addEventListener("abort", onAbort, { once: true });

      let buffer = "";
      let emitted = false; // any delta frame sent? drives the empty-reply error
      try {
        let done = false;
        while (!done) {
          const { done: upstreamDone, value } = await reader.read();
          if (upstreamDone) break;
          buffer += decoder.decode(value, { stream: true });

          let nl: number;
          while ((nl = buffer.indexOf("\n")) !== -1) {
            const line = buffer.slice(0, nl).replace(/\r$/, "");
            buffer = buffer.slice(nl + 1);

            // Skip comments, event fields, and blank lines.
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (!payload) continue;
            if (payload === "[DONE]") {
              done = true;
              break;
            }

            let text = "";
            try {
              const parsed = JSON.parse(payload) as {
                choices?: {
                  delta?: { content?: unknown };
                  message?: { content?: unknown };
                }[];
              };
              const choice = parsed?.choices?.[0];
              const raw = choice?.delta?.content ?? choice?.message?.content;
              if (typeof raw === "string") text = raw;
            } catch {
              // Plain-text chunk (non-SSE upstream) — treat as literal text.
              text = payload;
            }
            if (text) {
              send({ type: "delta", text });
              emitted = true;
            }
          }
        }

        // Flush a trailing partial line that never got its newline.
        const trailing = buffer.replace(/\r$/, "").trim();
        if (trailing.startsWith("data:")) {
          const payload = trailing.slice(5).trim();
          if (payload && payload !== "[DONE]") {
            try {
              const parsed = JSON.parse(payload) as {
                choices?: { delta?: { content?: unknown } }[];
              };
              const raw = parsed?.choices?.[0]?.delta?.content;
              if (typeof raw === "string" && raw) {
                send({ type: "delta", text: raw });
                emitted = true;
              }
            } catch {
              // ignore malformed trailing frame
            }
          }
        }

        if (emitted) {
          send({ type: "done" });
        } else {
          // Zero content frames arrived. Almost always an upstream auth/config
          // problem (e.g. "missing X-Token header" wrapped in a 200 response) —
          // report it instead of ending silently with an empty assistant turn.
          send({
            type: "error",
            message:
              "The AI service returned an empty response. This usually indicates an authentication or configuration problem — open the AI self-check at the top of this tab (or GET /api/ai/health) for details.",
          });
        }
        close();
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : String(err),
        });
        close();
      } finally {
        signal.removeEventListener("abort", onAbort);
        try {
          reader.releaseLock();
        } catch {
          // reader already released
        }
      }
    },
    cancel() {
      void upstream.cancel().catch(() => {});
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function POST(req: Request) {
  let body: {
    messages?: ChatMessage[];
    places?: Place[];
    stream?: boolean;
  };
  try {
    body = (await req.json()) as {
      messages?: ChatMessage[];
      places?: Place[];
      stream?: boolean;
    };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const places = Array.isArray(body.places) ? body.places : [];

  if (messages.length === 0) {
    return Response.json(
      { error: "messages must be a non-empty array." },
      { status: 400 }
    );
  }

  // Streaming mode (SSE).
  if (body.stream === true) {
    try {
      const upstream = await aiChatStream(messages, places);
      return streamChatResponse(upstream, req.signal);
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

  // Non-streaming mode (backward compatible).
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
