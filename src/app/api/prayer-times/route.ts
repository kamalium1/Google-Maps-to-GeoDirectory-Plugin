import https from "https";
import type { NextRequest } from "next/server";

// Upstream Aladhan requests can be slow — allow up to 60s on Vercel.
export const maxDuration = 60;

const ALADHAN_BASE = "https://api.aladhan.com/v1";

function todayDDMMYYYY(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
}

interface HttpTextResult {
  ok: boolean;
  status: number;
  text: string;
}

/**
 * GET a URL as text over Node's https module with IPv4 forced.
 *
 * Node's global fetch (undici) hangs when DNS returns an AAAA record first
 * on networks without an IPv6 route (e.g. container sandboxes) — api.aladhan.com
 * behaves this way. Forcing A-record resolution avoids that, and public APIs
 * all support IPv4, so this works both locally and on serverless.
 */
function getIpv4(url: string, timeoutMs = 15000): Promise<HttpTextResult> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port ? Number(parsed.port) : 443,
        path: parsed.pathname + parsed.search,
        method: "GET",
        family: 4,
        timeout: timeoutMs,
      },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          const status = res.statusCode ?? 500;
          resolve({ ok: status < 400, status, text: data });
        });
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error(`Upstream request timed out after ${timeoutMs}ms`));
    });
    req.on("error", reject);
    req.end();
  });
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const lat = params.get("lat");
  const lng = params.get("lng");
  const date = params.get("date") || todayDDMMYYYY();
  const method = params.get("method") || "2";

  if (lat === null || lng === null) {
    return Response.json(
      { error: "lat and lng query parameters are required." },
      { status: 400 }
    );
  }

  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
    return Response.json(
      { error: "lat and lng must be valid numbers." },
      { status: 400 }
    );
  }

  const url = `${ALADHAN_BASE}/timings/${encodeURIComponent(
    date
  )}?latitude=${latNum}&longitude=${lngNum}&method=${encodeURIComponent(
    method
  )}`;

  try {
    const res = await getIpv4(url);
    if (!res.ok) {
      return Response.json(
        {
          error: `Aladhan API error: HTTP ${res.status} ${res.text.slice(
            0,
            200
          )}`.trim(),
        },
        { status: 502 }
      );
    }

    let json: { data?: { timings?: unknown; date?: unknown; meta?: unknown } };
    try {
      json = JSON.parse(res.text);
    } catch {
      return Response.json(
        { error: "Aladhan API returned invalid JSON." },
        { status: 502 }
      );
    }

    if (!json?.data) {
      return Response.json(
        { error: "Aladhan API returned no data." },
        { status: 502 }
      );
    }

    return Response.json(json.data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return Response.json(
      { error: `Failed to fetch prayer times: ${msg}` },
      { status: 502 }
    );
  }
}
