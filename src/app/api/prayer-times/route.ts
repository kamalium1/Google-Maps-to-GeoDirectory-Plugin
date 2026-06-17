import type { NextRequest } from "next/server";

const ALADHAN_BASE = "https://api.aladhan.com/v1";

function todayDDMMYYYY(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = String(d.getFullYear());
  return `${dd}-${mm}-${yyyy}`;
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
    const res = await fetch(url);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return Response.json(
        {
          error: `Aladhan API error: HTTP ${res.status} ${text.slice(
            0,
            200
          )}`.trim(),
        },
        { status: 502 }
      );
    }

    const json = (await res.json()) as {
      data?: { timings?: unknown; date?: unknown; meta?: unknown };
    };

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
