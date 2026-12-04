import { getZAI, AIConfigError } from "@/lib/ai";
import type { Place } from "@/lib/types";

// Image generation can take a while — allow up to 60s on Vercel.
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

  const category = place.categories?.[0] || "place of worship";
  const city = place.city?.trim() || "";
  const country = place.country?.trim() || "";
  const locationPart = [city, country].filter(Boolean).join(", ");

  const prompt = [
    "architectural, photographic, professional",
    `a welcoming ${place.title}`,
    `${category}`,
    locationPart ? `located in ${locationPart}` : "",
    "exterior view, daylight, high detail",
  ]
    .filter(Boolean)
    .join(" ");

  try {
    const zai = await getZAI();

    const response = await zai.images.generations.create({
      prompt,
      size: "1024x1024",
    });

    const base64 = response?.data?.[0]?.base64;
    if (!base64) {
      return Response.json(
        { error: "Image generation returned no data." },
        { status: 500 }
      );
    }

    // When Vercel Blob is configured, persist the image and return a real,
    // cacheable, shareable URL. Otherwise fall back to an inline data URL.
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const { put } = await import("@vercel/blob");
        const buffer = Buffer.from(base64, "base64");
        const safeName =
          (place.title || "place")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 40) || "place";
        const blob = await put(
          `places/${safeName}-${Date.now()}.png`,
          buffer,
          { access: "public", contentType: "image/png" }
        );
        return Response.json({ imageUrl: blob.url, persisted: true });
      } catch (blobErr) {
        // Blob upload failed (quota, network, …) — fall back to a data URL.
        console.error("Vercel Blob upload failed:", blobErr);
      }
    }

    // Inline fallback: the SDK returns base64 image data only (no hosted URL),
    // so we expose a data URL that the browser can render directly.
    const imageUrl = `data:image/png;base64,${base64}`;
    return Response.json({ imageUrl, persisted: false });
  } catch (err) {
    if (err instanceof AIConfigError) {
      return Response.json(
        { error: err.message, code: "AI_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    let error = err instanceof Error ? err.message : String(err);
    // The SDK throws this TypeError when the image API answers HTTP 200 with
    // an error envelope (e.g. auth problems) instead of image data — translate
    // it into something the user can act on.
    if (error.includes("reading 'map'") || error.includes("reading 'data'")) {
      error =
        "The image service returned an unexpected response — usually an authentication problem (missing ZAI_TOKEN) or a plan limitation. Run the AI self-check in the AI Assistant tab (or GET /api/ai/health) for details.";
    }
    return Response.json({ error }, { status: 500 });
  }
}
