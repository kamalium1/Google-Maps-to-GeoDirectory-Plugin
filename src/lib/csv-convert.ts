// CSV conversion: Apify Google Places -> Place, and Place -> GeoDirectory CSV.
// GeoDirectory CSV columns reference:
//   post_title, post_content, post_address, post_city, post_region, post_country,
//   post_zip, post_latitude, post_longitude, post_phone, post_website, post_email,
//   post_category, post_tags, geodir_rating, post_status, post_type

import type { Place, ApifyPlaceItem, OpeningHours } from "./types";

function uid(): string {
  return "pl_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function parseOpeningHours(raw: unknown): OpeningHours | undefined {
  if (!raw) return undefined;
  if (typeof raw === "object" && !Array.isArray(raw)) return raw as OpeningHours;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as OpeningHours;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** Convert raw Apify Google Places items into our Place objects. */
export function apifyToPlaces(items: ApifyPlaceItem[]): Place[] {
  const now = new Date().toISOString();
  return items
    .filter((it) => it && (it.title || it.address))
    .map((it) => {
      const lat = it.location?.lat;
      const lng = it.location?.lng;
      return {
        id: uid(),
        placeId: it.placeId,
        title: it.title ?? "Untitled place",
        description: it.description,
        address: it.address,
        city: it.city,
        region: it.region,
        country: it.country,
        postalCode: it.postalCode,
        latitude: typeof lat === "number" ? lat : undefined,
        longitude: typeof lng === "number" ? lng : undefined,
        phone: it.phone,
        website: it.website,
        email: it.email,
        rating: typeof it.totalScore === "number" ? it.totalScore : undefined,
        reviewsCount: typeof it.reviewsCount === "number" ? it.reviewsCount : undefined,
        priceLevel: it.priceLevel,
        categories: it.categories,
        openingHours: parseOpeningHours(it.openingHours),
        imageUrl: it.imageUrl,
        source: "apify" as const,
        createdAt: now,
        updatedAt: now,
      };
    });
}

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  let s: string;
  if (Array.isArray(value)) s = value.join(",");
  else if (typeof value === "object") s = JSON.stringify(value);
  else s = String(value);
  s = s.replace(/"/g, '""');
  if (/[",\n\r]/.test(s)) s = `"${s}"`;
  return s;
}

const GD_COLUMNS = [
  "post_title",
  "post_content",
  "post_address",
  "post_city",
  "post_region",
  "post_country",
  "post_zip",
  "post_latitude",
  "post_longitude",
  "post_phone",
  "post_website",
  "post_email",
  "post_category",
  "post_tags",
  "geodir_rating",
  "post_status",
  "post_type",
] as const;

/** Convert Place[] into GeoDirectory-compatible CSV text. */
export function placesToGeoDirectoryCSV(places: Place[]): string {
  const rows = places.map((p) => [
    p.title,
    p.aiDescription ?? p.description ?? "",
    p.address ?? "",
    p.city ?? "",
    p.region ?? "",
    p.country ?? "",
    p.postalCode ?? "",
    p.latitude ?? "",
    p.longitude ?? "",
    p.phone ?? "",
    p.website ?? "",
    p.email ?? "",
    (p.categories ?? []).join(",") || (p.aiCategory ?? ""),
    (p.tags ?? []).join(","),
    p.rating ?? "",
    "publish",
    "gd_place",
  ]);
  const header = GD_COLUMNS.join(",");
  const body = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  return `${header}\n${body}`;
}

/** Robust CSV line parser that handles quoted fields, commas, newlines. */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") {
        row.push(field);
        field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        field = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
      } else {
        field += c;
      }
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.length > 1 || row[0] !== "") rows.push(row);
  }
  return rows;
}

/** Parse a GeoDirectory-style CSV (or any place CSV) back into Place objects. */
export function csvTextToPlaces(text: string): Place[] {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const now = new Date().toISOString();

  const idx = (names: string[]): number =>
    headers.findIndex((h) => names.includes(h));

  const iTitle = idx(["post_title", "title", "name"]);
  const iContent = idx(["post_content", "content", "description"]);
  const iAddress = idx(["post_address", "address"]);
  const iCity = idx(["post_city", "city"]);
  const iRegion = idx(["post_region", "region", "state"]);
  const iCountry = idx(["post_country", "country"]);
  const iZip = idx(["post_zip", "zip", "postal_code", "postcode"]);
  const iLat = idx(["post_latitude", "latitude", "lat"]);
  const iLng = idx(["post_longitude", "longitude", "lng", "lon"]);
  const iPhone = idx(["post_phone", "phone", "telephone"]);
  const iWebsite = idx(["post_website", "website", "url"]);
  const iEmail = idx(["post_email", "email"]);
  const iCat = idx(["post_category", "category", "categories"]);
  const iTags = idx(["post_tags", "tags"]);
  const iRating = idx(["geodir_rating", "rating", "total_score"]);

  const places: Place[] = [];
  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    const get = (i: number) => (i >= 0 ? cells[i]?.trim() ?? "" : "");
    const title = get(iTitle);
    if (!title) continue;
    const lat = parseFloat(get(iLat));
    const lng = parseFloat(get(iLng));
    const rating = parseFloat(get(iRating));
    places.push({
      id: uid(),
      title,
      description: get(iContent) || undefined,
      address: get(iAddress) || undefined,
      city: get(iCity) || undefined,
      region: get(iRegion) || undefined,
      country: get(iCountry) || undefined,
      postalCode: get(iZip) || undefined,
      latitude: !isNaN(lat) ? lat : undefined,
      longitude: !isNaN(lng) ? lng : undefined,
      phone: get(iPhone) || undefined,
      website: get(iWebsite) || undefined,
      email: get(iEmail) || undefined,
      rating: !isNaN(rating) ? rating : undefined,
      categories: get(iCat)
        ? get(iCat).split(",").map((s) => s.trim()).filter(Boolean)
        : undefined,
      tags: get(iTags)
        ? get(iTags).split(",").map((s) => s.trim()).filter(Boolean)
        : undefined,
      source: "csv",
      createdAt: now,
      updatedAt: now,
    });
  }
  return places;
}

/** Trigger a client-side file download for text content. */
export function downloadText(filename: string, text: string, mime = "text/plain") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
