import type { NextRequest } from "next/server";
import type { ScrapeConfig, ApifyPlaceItem, JobStatus } from "@/lib/types";

// Apify jobs + dataset fetches can take a while — allow up to 60s on Vercel.
export const maxDuration = 60;

// Apify actor for Google Places scraping.
const APIFY_ACTOR_ID = "compass~crawler-google-places";
const APIFY_BASE = "https://api.apify.com/v2";

/** Map an Apify run status string to our internal JobStatus. */
function mapStatus(apifyStatus: string | undefined): {
  status: JobStatus;
  message: string;
} {
  switch ((apifyStatus ?? "").toUpperCase()) {
    case "RUNNING":
    case "READY":
      return { status: "running", message: "Scraping in progress…" };
    case "SUCCEEDED":
      return { status: "succeeded", message: "Scrape complete." };
    case "FAILED":
      return { status: "failed", message: "Apify run failed." };
    case "TIMED-OUT":
      return { status: "failed", message: "Apify run timed out." };
    case "ABORTED":
      return { status: "failed", message: "Apify run was aborted." };
    default:
      return { status: "running", message: apifyStatus ?? "Running" };
  }
}

/**
 * Derive a reasonable ISO 3166-1 alpha-2 country code from the user-provided
 * country string. Returns "" if we can't be confident — Apify accepts the raw
 * country string too, so "" is safe.
 */
function deriveCountryCode(country: string): string {
  const map: Record<string, string> = {
    "new zealand": "nz",
    nz: "nz",
    australia: "au",
    au: "au",
    "united states": "us",
    usa: "us",
    us: "us",
    "united kingdom": "gb",
    uk: "gb",
    gb: "gb",
    canada: "ca",
    ca: "ca",
    india: "in",
    in: "in",
    pakistan: "pk",
    pk: "pk",
    indonesia: "id",
    id: "id",
    malaysia: "my",
    my: "my",
    "saudi arabia": "sa",
    sa: "sa",
    uae: "ae",
    "united arab emirates": "ae",
    ae: "ae",
    turkey: "tr",
    tr: "tr",
    germany: "de",
    de: "de",
    france: "fr",
    fr: "fr",
    singapore: "sg",
    sg: "sg",
  };
  const key = country.trim().toLowerCase();
  return map[key] ?? "";
}

export async function POST(req: Request) {
  let body: Partial<ScrapeConfig>;
  try {
    body = (await req.json()) as Partial<ScrapeConfig>;
  } catch {
    return Response.json(
      { error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const apifyToken = body.apifyToken?.trim();
  if (!apifyToken) {
    return Response.json(
      {
        error:
          "Apify API token required. Click 'Load Demo Data' to explore without a token.",
      },
      { status: 400 }
    );
  }

  const searchTermsRaw = body.searchTerms ?? "";
  const searchStringsArray = searchTermsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (searchStringsArray.length === 0) {
    return Response.json(
      { error: "At least one search term is required." },
      { status: 400 }
    );
  }

  const maxResults =
    typeof body.maxResults === "number" && body.maxResults > 0
      ? body.maxResults
      : 20;

  const language = body.language?.trim() || "en";
  const country = body.country?.trim() || "";
  const countryCode = deriveCountryCode(country);

  try {
    const startUrl = `${APIFY_BASE}/acts/${APIFY_ACTOR_ID}/runs?token=${encodeURIComponent(
      apifyToken
    )}`;

    const startRes = await fetch(startUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        searchStringsArray,
        maxCrawledPlacesPerSearch: maxResults,
        language,
        countryCode,
      }),
    });

    if (!startRes.ok) {
      const text = await startRes.text().catch(() => "");
      return Response.json(
        {
          error: `Failed to start Apify job: HTTP ${startRes.status} ${text.slice(
            0,
            200
          )}`.trim(),
        },
        { status: 502 }
      );
    }

    const startJson = (await startRes.json()) as {
      data?: { id?: string };
    };

    const jobId = startJson?.data?.id;
    if (!jobId) {
      return Response.json(
        { error: "Apify did not return a job id." },
        { status: 502 }
      );
    }

    return Response.json({ jobId });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return Response.json(
      { error: `Failed to start Apify job: ${msg}` },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const jobId = params.get("jobId");
  const token = params.get("token");

  if (!jobId) {
    return Response.json(
      { error: "Missing jobId query parameter." },
      { status: 400 }
    );
  }
  if (!token) {
    return Response.json(
      { error: "Missing token query parameter." },
      { status: 400 }
    );
  }

  try {
    const runRes = await fetch(
      `${APIFY_BASE}/actor-runs/${encodeURIComponent(
        jobId
      )}?token=${encodeURIComponent(token)}`
    );
    if (!runRes.ok) {
      const text = await runRes.text().catch(() => "");
      return Response.json(
        {
          error: `Failed to poll Apify run: HTTP ${runRes.status} ${text.slice(
            0,
            200
          )}`.trim(),
        },
        { status: 502 }
      );
    }

    const runJson = (await runRes.json()) as {
      data?: {
        id?: string;
        status?: string;
        defaultDatasetId?: string;
        stats?: {
          totalInputItems?: number;
          processedInputItems?: number;
          expectedOutputItems?: number;
        };
      };
    };

    const data = runJson?.data ?? {};
    const { status, message } = mapStatus(data.status);

    let progress = 0;
    if (status === "running") {
      const processed = data.stats?.processedInputItems ?? 0;
      const total =
        data.stats?.totalInputItems ??
        data.stats?.expectedOutputItems ??
        0;
      progress = total > 0 ? Math.min(0.95, processed / total) : 0.5;
    } else if (status === "succeeded") {
      progress = 1;
    } else if (status === "failed") {
      progress = 0;
    }

    if (status !== "succeeded") {
      return Response.json({
        status,
        progress,
        message,
        resultsCount: 0,
      });
    }

    // Fetch the dataset items.
    const datasetId = data.defaultDatasetId;
    if (!datasetId) {
      return Response.json({
        status,
        progress,
        message: "No dataset id found for this run.",
        results: [],
        resultsCount: 0,
      });
    }

    const itemsRes = await fetch(
      `${APIFY_BASE}/datasets/${encodeURIComponent(
        datasetId
      )}/items?token=${encodeURIComponent(token)}`
    );
    if (!itemsRes.ok) {
      const text = await itemsRes.text().catch(() => "");
      return Response.json(
        {
          error: `Failed to fetch dataset items: HTTP ${itemsRes.status} ${text.slice(
            0,
            200
          )}`.trim(),
        },
        { status: 502 }
      );
    }

    const items = (await itemsRes.json()) as ApifyPlaceItem[];
    return Response.json({
      status,
      progress,
      message,
      results: items,
      resultsCount: items.length,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return Response.json(
      { error: `Failed to poll Apify job: ${msg}` },
      { status: 502 }
    );
  }
}
