import { getZAI } from "@/lib/ai";
import type { Place } from "@/lib/types";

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

    // The SDK returns base64 image data only (no hosted URL), so we expose a
    // data URL that the browser can render directly.
    const imageUrl = `data:image/png;base64,${base64}`;
    return Response.json({ imageUrl });
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return Response.json({ error }, { status: 500 });
  }
}
