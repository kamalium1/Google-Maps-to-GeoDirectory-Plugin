import { getAIHealth } from "@/lib/ai";

// The self-check performs a live API call — allow time on Vercel.
export const maxDuration = 30;

// Always evaluate fresh (env vars, config file, live upstream state).
export const dynamic = "force-dynamic";

/**
 * GET /api/ai/health — AI service self-check.
 *
 * Reports (booleans only, never secret values):
 *  - which ZAI_* / SDK config values are present and where they come from
 *    (environment variables vs .z-ai-config file),
 *  - the result of a tiny live chat request (latency, reply, or the exact
 *    upstream error),
 *  - actionable hints for the most common failure modes (missing ZAI_TOKEN,
 *    missing model on OpenAI-compatible endpoints, bad base URL, …).
 */
export async function GET() {
  const report = await getAIHealth();
  return Response.json(report, {
    headers: { "Cache-Control": "no-store" },
  });
}
