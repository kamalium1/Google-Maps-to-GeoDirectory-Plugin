// Export utilities: KML, GeoJSON, JSON, vCard, WordPress WXR XML, print report.
import type { Place } from "./types";

function xmlEscape(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeCoords(p: Place): { lat: number; lng: number } | null {
  if (typeof p.latitude === "number" && typeof p.longitude === "number") {
    return { lat: p.latitude, lng: p.longitude };
  }
  return null;
}

/** KML for Google Earth / GIS. */
export function placesToKML(places: Place[], docName = "Places"): string {
  const styles = `
  <Style id="placeStyle">
    <IconStyle>
      <color>ff10b981</color>
      <scale>1.1</scale>
      <Icon><href>https://maps.google.com/mapfiles/kml/paddle/ylw-stars.png</href></Icon>
    </IconStyle>
  </Style>`;
  const placemarks = places
    .map((p) => {
      const c = safeCoords(p);
      if (!c) return "";
      const desc = [
        p.aiDescription ?? p.description ?? "",
        p.address ? `Address: ${p.address}` : "",
        p.phone ? `Phone: ${p.phone}` : "",
        p.website ? `Website: ${p.website}` : "",
        typeof p.rating === "number" ? `Rating: ${p.rating}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      return `
    <Placemark>
      <name>${xmlEscape(p.title)}</name>
      <description>${xmlEscape(desc)}</description>
      <styleUrl>#placeStyle</styleUrl>
      <Point><coordinates>${c.lng},${c.lat},0</coordinates></Point>
    </Placemark>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${xmlEscape(docName)}</name>${styles}${placemarks}
  </Document>
</kml>`;
}

/** GeoJSON FeatureCollection. */
export function placesToGeoJSON(places: Place[]): string {
  const features = places
    .map((p) => {
      const c = safeCoords(p);
      if (!c) return null;
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: [c.lng, c.lat] },
        properties: {
          name: p.title,
          description: p.aiDescription ?? p.description ?? "",
          address: p.address,
          city: p.city,
          region: p.region,
          country: p.country,
          phone: p.phone,
          website: p.website,
          email: p.email,
          rating: p.rating,
          reviewsCount: p.reviewsCount,
          categories: p.categories,
          tags: p.tags,
          id: p.id,
        },
      };
    })
    .filter(Boolean);
  return JSON.stringify({ type: "FeatureCollection", features }, null, 2);
}

/** Raw JSON dump. */
export function placesToJSON(places: Place[]): string {
  return JSON.stringify(places, null, 2);
}

/** vCard (3.0) for a single place. */
export function placeToVCard(p: Place): string {
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${p.title}`];
  if (p.address || p.city || p.region || p.country) {
    const parts = [p.address, p.city, p.region, p.postalCode, p.country]
      .filter(Boolean)
      .join(";");
    lines.push(`ADR:;;${parts}`);
  }
  if (p.phone) lines.push(`TEL;TYPE=WORK:${p.phone}`);
  if (p.email) lines.push(`EMAIL:${p.email}`);
  if (p.website) lines.push(`URL:${p.website}`);
  if (p.latitude && p.longitude)
    lines.push(`GEO:${p.latitude};${p.longitude}`);
  if (p.categories?.length) lines.push(`CATEGORIES:${p.categories.join(",")}`);
  lines.push("END:VCARD");
  return lines.join("\n");
}

export function placesToVCard(places: Place[]): string {
  return places.map(placeToVCard).join("\n\n");
}

/** WordPress eXtended RSS (WXR) export — can be imported via WP Importer.
 *  Creates one post per place with a `gd_place` post type + meta fields. */
export function placesToWXR(places: Place[]): string {
  const now = new Date().toISOString();
  const site = "https://example.com";
  const items = places
    .map((p, i) => {
      const content = xmlEscape(
        p.aiDescription ?? p.description ?? p.address ?? ""
      );
      const cats = (p.categories ?? ["Mosque"]).map(
        (c) => `    <category domain="gd_placecategory" nicename="${xmlEscape(c.toLowerCase().replace(/\s+/g, "-"))}"><![CDATA[${xmlEscape(c)}]]></category>`
      ).join("\n");
      const metas = [
        ["street", p.address],
        ["city", p.city],
        ["region", p.region],
        ["country", p.country],
        ["zip", p.postalCode],
        ["latitude", p.latitude?.toString()],
        ["longitude", p.longitude?.toString()],
        ["phone", p.phone],
        ["website", p.website],
        ["email", p.email],
        ["rating", p.rating?.toString()],
      ]
        .filter(([, v]) => v)
        .map(
          ([k, v]) =>
            `    <wp:postmeta><wp:meta_key>geodir_${k}</wp:meta_key><wp:meta_value><![CDATA[${xmlEscape(
              v
            )}]]></wp:meta_value></wp:postmeta>`
        )
        .join("\n");
      return `  <item>
    <title>${xmlEscape(p.title)}</title>
    <pubDate>${new Date(p.createdAt ?? now).toUTCString()}</pubDate>
    <dc:creator><![CDATA[admin]]></dc:creator>
    <guid isPermaLink="false">${site}/?post_type=gd_place&#038;p=${i + 1}</guid>
    <description></description>
    <content:encoded><![CDATA[${content}]]></content:encoded>
    <wp:post_id>${i + 1}</wp:post_id>
    <wp:post_date><![CDATA[${p.createdAt ?? now}]]></wp:post_date>
    <wp:post_date_gmt><![CDATA[${p.createdAt ?? now}]]></wp:post_date_gmt>
    <wp:post_type><![CDATA[gd_place]]></wp:post_type>
    <wp:status><![CDATA[publish]]></wp:status>
${cats}
${metas}
  </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:wfw="http://wellformedweb.org/CommentAPI/"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:wp="http://wordpress.org/export/1.2/">
<channel>
  <title>GeoDirectory Import</title>
  <link>${site}</link>
  <description>Places exported from Google Maps to GeoDirectory tool</description>
  <pubDate>${new Date().toUTCString()}</pubDate>
  <language>en</language>
  <wp:wxr_version>1.2</wp:wxr_version>
  <wp:base_site_url>${site}</wp:base_site_url>
  <wp:base_blog_url>${site}</wp:base_blog_url>
${items}
</channel>
</rss>`;
}

/** Open a printable HTML report window with statistics + place list. */
export function printReport(places: Place[]): void {
  if (typeof window === "undefined") return;
  const total = places.length;
  const withRating = places.filter((p) => typeof p.rating === "number");
  const avg =
    withRating.length > 0
      ? (
          withRating.reduce((s, p) => s + (p.rating ?? 0), 0) / withRating.length
        ).toFixed(2)
      : "—";
  const regions = new Set(places.map((p) => p.region).filter(Boolean));
  const top = [...places]
    .filter((p) => typeof p.rating === "number")
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 10);

  const rows = places
    .map(
      (p) => `<tr>
      <td>${xmlEscape(p.title)}</td>
      <td>${xmlEscape(p.city ?? "")}</td>
      <td>${xmlEscape(p.region ?? "")}</td>
      <td>${xmlEscape(p.address ?? "")}</td>
      <td>${xmlEscape(p.phone ?? "")}</td>
      <td>${typeof p.rating === "number" ? p.rating : "—"}</td>
      <td>${xmlEscape(p.website ?? "")}</td>
    </tr>`
    )
    .join("");

  const html = `<!doctype html><html><head><meta charset="utf-8"/>
  <title>Places Report</title>
  <style>
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;padding:32px;max-width:1000px;margin:auto}
    h1{color:#047857;border-bottom:3px solid #10b981;padding-bottom:8px}
    .stats{display:flex;gap:16px;flex-wrap:wrap;margin:20px 0}
    .stat{flex:1;min-width:140px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:14px}
    .stat b{display:block;font-size:26px;color:#047857}
    table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}
    th,td{border:1px solid #e2e8f0;padding:8px;text-align:left}
    th{background:#f0fdf4;color:#065f46}
    tr:nth-child(even){background:#f8fafc}
    @media print{body{padding:0}}
  </style></head><body>
  <h1>Places Report</h1>
  <div class="stats">
    <div class="stat"><b>${total}</b>Total places</div>
    <div class="stat"><b>${avg}</b>Average rating</div>
    <div class="stat"><b>${regions.size}</b>Regions covered</div>
    <div class="stat"><b>${withRating.length}</b>With ratings</div>
  </div>
  ${
    top.length
      ? `<h2>Top rated</h2><ol>${top
          .map((p) => `<li><b>${xmlEscape(p.title)}</b> — ${p.rating} (${xmlEscape(p.city ?? "")})</li>`)
          .join("")}</ol>`
      : ""
  }
  <h2>All places</h2>
  <table><thead><tr><th>Name</th><th>City</th><th>Region</th><th>Address</th><th>Phone</th><th>Rating</th><th>Website</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <script>window.onload=function(){window.print()}</script>
  </body></html>`;

  const w = window.open("", "_blank");
  if (w) {
    w.document.write(html);
    w.document.close();
  }
}
