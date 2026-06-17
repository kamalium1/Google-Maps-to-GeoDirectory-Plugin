import type { ApifyPlaceResult } from './types';

// ============================================================
// XML / KML Helpers
// ============================================================

/**
 * Escape special characters for safe inclusion in XML content.
 * Handles &, <, >, ", and ' characters.
 */
function escapeXml(value: string): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Safely convert a nullable value to a string, returning empty string for null/undefined.
 */
function safeStr(value: string | null | undefined): string {
  return value ?? '';
}

/**
 * Safely convert a nullable number to a string, returning empty string for null/undefined.
 */
function safeNum(value: number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value);
}

/**
 * Format opening hours into a human-readable string.
 */
function formatHours(hours: ApifyPlaceResult['openingHours']): string {
  if (!hours || !Array.isArray(hours) || hours.length === 0) return '';
  return hours
    .map((h) => {
      const day = h.day || '';
      const hrs = h.hours && h.hours.length > 0 ? h.hours.join(', ') : 'Closed';
      return `${day}: ${hrs}`;
    })
    .join('\n');
}

// ============================================================
// KML Export
// ============================================================

/**
 * Build an HTML description for a KML Placemark.
 * Contains formatted details: address, phone, website, rating, hours, categories.
 */
function buildKmlDescription(place: ApifyPlaceResult): string {
  const lines: string[] = [];

  lines.push('<![CDATA[');
  lines.push('<div style="font-family: Arial, sans-serif; max-width: 400px;">');

  // Status badges
  if (place.permanentlyClosed) {
    lines.push('<div style="color: #dc2626; font-weight: bold; margin-bottom: 8px;">Permanently Closed</div>');
  } else if (place.temporarilyClosed) {
    lines.push('<div style="color: #f59e0b; font-weight: bold; margin-bottom: 8px;">Temporarily Closed</div>');
  }

  // Address
  if (place.address) {
    lines.push(`<div style="margin-bottom: 4px;"><strong>Address:</strong> ${escapeXml(place.address)}</div>`);
  }

  // City, Region, Postal Code
  const locationParts = [place.city, place.state, place.postalCode].filter(Boolean);
  if (locationParts.length > 0) {
    lines.push(`<div style="margin-bottom: 4px;"><strong>Location:</strong> ${escapeXml(locationParts.join(', '))}</div>`);
  }

  // Phone
  if (place.phones && place.phones.length > 0) {
    lines.push(`<div style="margin-bottom: 4px;"><strong>Phone:</strong> ${escapeXml(place.phones.join(', '))}</div>`);
  }

  // Website
  if (place.website) {
    lines.push(`<div style="margin-bottom: 4px;"><strong>Website:</strong> <a href="${escapeXml(place.website)}">${escapeXml(place.website)}</a></div>`);
  }

  // Rating
  if (place.totalScore !== null && place.totalScore !== undefined) {
    const stars = '★'.repeat(Math.round(place.totalScore)) + '☆'.repeat(5 - Math.round(place.totalScore));
    const reviewInfo = place.reviewsCount ? ` (${place.reviewsCount} reviews)` : '';
    lines.push(`<div style="margin-bottom: 4px;"><strong>Rating:</strong> ${stars} ${place.totalScore}/5${reviewInfo}</div>`);
  }

  // Opening Hours
  const hoursStr = formatHours(place.openingHours);
  if (hoursStr) {
    lines.push(`<div style="margin-bottom: 4px;"><strong>Hours:</strong><br/><pre style="margin: 2px 0; font-size: 12px;">${escapeXml(hoursStr)}</pre></div>`);
  }

  // Categories
  if (place.categories && place.categories.length > 0) {
    lines.push(`<div style="margin-bottom: 4px;"><strong>Categories:</strong> ${escapeXml(place.categories.join(', '))}</div>`);
  }

  // Google Maps link
  if (place.url) {
    lines.push(`<div style="margin-top: 8px;"><a href="${escapeXml(place.url)}">View on Google Maps</a></div>`);
  }

  lines.push('</div>');
  lines.push(']]>');

  return lines.join('\n');
}

/**
 * Build KML ExtendedData schema data for a place.
 */
function buildKmlExtendedData(place: ApifyPlaceResult): string {
  const fields: Array<{ name: string; value: string }> = [
    { name: 'placeId', value: place.placeId },
    { name: 'title', value: place.title },
    { name: 'address', value: safeStr(place.address) },
    { name: 'street', value: safeStr(place.street) },
    { name: 'city', value: safeStr(place.city) },
    { name: 'state', value: safeStr(place.state) },
    { name: 'postalCode', value: safeStr(place.postalCode) },
    { name: 'countryCode', value: safeStr(place.countryCode) },
    { name: 'neighborhood', value: safeStr(place.neighborhood) },
    { name: 'latitude', value: safeNum(place.location?.lat) },
    { name: 'longitude', value: safeNum(place.location?.lng) },
    { name: 'totalScore', value: safeNum(place.totalScore) },
    { name: 'reviewsCount', value: safeNum(place.reviewsCount) },
    { name: 'phone', value: place.phones && place.phones.length > 0 ? place.phones[0] : '' },
    { name: 'website', value: safeStr(place.website) },
    { name: 'url', value: place.url },
    { name: 'categoryName', value: safeStr(place.categoryName) },
    { name: 'categories', value: (place.categories || []).join(', ') },
    { name: 'imageUrl', value: safeStr(place.imageUrl) },
    { name: 'price', value: safeStr(place.price) },
    { name: 'permanentlyClosed', value: String(place.permanentlyClosed) },
    { name: 'temporarilyClosed', value: String(place.temporarilyClosed) },
    { name: 'openingHours', value: formatHours(place.openingHours) },
    { name: 'scrapedAt', value: place.scrapedAt },
  ];

  return fields
    .map(
      (f) =>
        `        <Data name="${escapeXml(f.name)}"><value>${escapeXml(f.value)}</value></Data>`
    )
    .join('\n');
}

/**
 * Convert an array of ApifyPlaceResult to KML XML format for Google Earth.
 *
 * Produces a valid KML document with:
 * - Document-level name and description
 * - A shared mosque icon style (green)
 * - One Placemark per place with HTML description, ExtendedData, and Point coordinates
 */
export function convertToKML(places: ApifyPlaceResult[]): string {
  if (!places || places.length === 0) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>GeoDirectory Places</name>
    <description>Places exported from Google Maps via Google Maps to GeoDirectory WP</description>
  </Document>
</kml>`;
  }

  // Deduplicate by placeId
  const seen = new Set<string>();
  const uniquePlaces = places.filter((p) => {
    if (seen.has(p.placeId)) return false;
    seen.add(p.placeId);
    return true;
  });

  const placemarks = uniquePlaces
    .map((place) => {
      const lat = place.location?.lat ?? 0;
      const lng = place.location?.lng ?? 0;

      return `    <Placemark>
      <name>${escapeXml(place.title)}</name>
      <description>
${buildKmlDescription(place)}
      </description>
      <styleUrl>#mosqueStyle</styleUrl>
${buildKmlExtendedData(place)}
      <Point>
        <coordinates>${lng},${lat},0</coordinates>
      </Point>
    </Placemark>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>GeoDirectory Places</name>
    <description>Places exported from Google Maps via Google Maps to GeoDirectory WP</description>
    <Style id="mosqueStyle">
      <IconStyle>
        <color>ff00ff00</color>
        <scale>1.2</scale>
      </IconStyle>
    </Style>
${placemarks}
  </Document>
</kml>`;
}

// ============================================================
// GeoJSON Export
// ============================================================

/**
 * Convert an array of ApifyPlaceResult to GeoJSON FeatureCollection format.
 *
 * Each place becomes a Feature with:
 * - Point geometry (lng, lat)
 * - Properties containing all mosque metadata
 */
export function convertToGeoJSON(places: ApifyPlaceResult[]): string {
  if (!places || places.length === 0) {
    return JSON.stringify(
      {
        type: 'FeatureCollection',
        features: [],
      },
      null,
      2
    );
  }

  // Deduplicate by placeId
  const seen = new Set<string>();
  const uniquePlaces = places.filter((p) => {
    if (seen.has(p.placeId)) return false;
    seen.add(p.placeId);
    return true;
  });

  const features = uniquePlaces.map((place) => ({
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: [place.location?.lng ?? 0, place.location?.lat ?? 0],
    },
    properties: {
      placeId: place.placeId,
      title: place.title,
      address: place.address,
      street: place.street,
      city: place.city,
      state: place.state,
      postalCode: place.postalCode,
      countryCode: place.countryCode,
      neighborhood: place.neighborhood,
      totalScore: place.totalScore,
      reviewsCount: place.reviewsCount,
      url: place.url,
      price: place.price,
      imageUrl: place.imageUrl,
      website: place.website,
      phones: place.phones,
      emails: place.emails,
      categories: place.categories,
      categoryName: place.categoryName,
      permanentlyClosed: place.permanentlyClosed,
      temporarilyClosed: place.temporarilyClosed,
      openingHours: place.openingHours,
      scrapedAt: place.scrapedAt,
    },
  }));

  const geojson = {
    type: 'FeatureCollection' as const,
    features,
  };

  return JSON.stringify(geojson, null, 2);
}

// ============================================================
// vCard Export
// ============================================================

/**
 * Fold a vCard line according to RFC 6350 — lines longer than 75 characters
 * must be folded by inserting CRLF followed by a space.
 */
function foldVCardLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let remaining = line;
  // First chunk: 75 chars
  chunks.push(remaining.slice(0, 75));
  remaining = remaining.slice(75);
  // Subsequent chunks: 74 chars (because the leading space counts)
  while (remaining.length > 0) {
    chunks.push(` ${remaining.slice(0, 74)}`);
    remaining = remaining.slice(74);
  }
  return chunks.join('\r\n');
}

/**
 * Escape text for vCard format.
 * Backslashes, commas, and semicolons in text values must be escaped.
 */
function escapeVCard(value: string): string {
  if (!value) return '';
  return value
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Convert a single ApifyPlaceResult to vCard 3.0 format.
 *
 * Includes: N, FN, ADR, TEL, URL, NOTE, GEO fields.
 */
export function convertToVCard(place: ApifyPlaceResult): string {
  const lines: string[] = [];

  lines.push('BEGIN:VCARD');
  lines.push('VERSION:3.0');

  // Formatted name
  lines.push(foldVCardLine(`FN:${escapeVCard(place.title)}`));

  // Structured name — use the title as the family/organization name
  const nameParts = place.title.split(/\s+/);
  const familyName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : nameParts[0];
  const givenName = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : '';
  lines.push(foldVCardLine(`N:${escapeVCard(familyName)};${escapeVCard(givenName)};;;`));

  // Address — structured (PO Box;Extended;Street;City;Region;Postal;Country)
  const countryCode = place.countryCode?.toUpperCase() || 'NZ';
  const countryName = countryCode === 'NZ' ? 'New Zealand' : countryCode;
  const adrParts = [
    '', // PO Box
    '', // Extended address
    escapeVCard(safeStr(place.street) || escapeVCard(safeStr(place.address))),
    escapeVCard(safeStr(place.city)),
    escapeVCard(safeStr(place.state)),
    escapeVCard(safeStr(place.postalCode)),
    countryName,
  ];
  lines.push(foldVCardLine(`ADR;TYPE=WORK:${adrParts.join(';')}`));

  // Phone numbers
  if (place.phones && place.phones.length > 0) {
    for (const phone of place.phones) {
      lines.push(foldVCardLine(`TEL;TYPE=WORK,VOICE:${escapeVCard(phone)}`));
    }
  }

  // Email
  if (place.emails && place.emails.length > 0) {
    for (const email of place.emails) {
      lines.push(foldVCardLine(`EMAIL;TYPE=WORK:${escapeVCard(email)}`));
    }
  }

  // Website URL
  if (place.website) {
    lines.push(foldVCardLine(`URL;TYPE=WORK:${escapeVCard(place.website)}`));
  }

  // Geo coordinates
  if (place.location) {
    lines.push(foldVCardLine(`GEO:${place.location.lat},${place.location.lng}`));
  }

  // Note — include rating, categories, status, and opening hours
  const noteParts: string[] = [];
  if (place.categoryName) noteParts.push(`Category: ${place.categoryName}`);
  if (place.categories && place.categories.length > 0) {
    noteParts.push(`Tags: ${place.categories.join(', ')}`);
  }
  if (place.totalScore !== null && place.totalScore !== undefined) {
    const reviewStr = place.reviewsCount ? ` (${place.reviewsCount} reviews)` : '';
    noteParts.push(`Rating: ${place.totalScore}/5${reviewStr}`);
  }
  if (place.permanentlyClosed) noteParts.push('Status: Permanently Closed');
  else if (place.temporarilyClosed) noteParts.push('Status: Temporarily Closed');
  const hoursText = formatHours(place.openingHours);
  if (hoursText) noteParts.push(`Hours:\n${hoursText}`);
  if (place.url) noteParts.push(`Google Maps: ${place.url}`);

  if (noteParts.length > 0) {
    const noteText = noteParts.join('\\n');
    lines.push(foldVCardLine(`NOTE:${escapeVCard(noteText)}`));
  }

  // Photo / logo
  if (place.imageUrl) {
    lines.push(foldVCardLine(`PHOTO;VALUE=URI:${escapeVCard(place.imageUrl)}`));
  }

  lines.push('END:VCARD');

  return lines.join('\r\n');
}
