import { NextRequest, NextResponse } from 'next/server';
import type { ApifyPlaceResult, ConvertResponse, GeoDirectoryRow } from '@/lib/types';
import { COUNTRY_CODE_MAP } from '@/lib/types';

function escapeCsvField(value: string): string {
  if (!value) return '""';
  // If the field contains a comma, quote, or newline, wrap it in quotes
  if (value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatOpeningHours(hours: ApifyPlaceResult['openingHours']): string {
  if (!hours || !Array.isArray(hours) || hours.length === 0) return '';
  return hours
    .map((h) => {
      const dayStr = h.day || '';
      const hoursStr = h.hours && h.hours.length > 0 ? h.hours.join(', ') : 'Closed';
      return `${dayStr}: ${hoursStr}`;
    })
    .join('; ');
}

function buildPostContent(place: ApifyPlaceResult): string {
  const parts: string[] = [];
  if (place.categoryName) {
    parts.push(`Category: ${place.categoryName}`);
  }
  if (place.categories && place.categories.length > 0) {
    parts.push(`Tags: ${place.categories.join(', ')}`);
  }
  if (place.address) {
    parts.push(`Address: ${place.address}`);
  }
  if (place.totalScore !== null && place.totalScore !== undefined) {
    parts.push(`Rating: ${place.totalScore}/5`);
  }
  if (place.reviewsCount !== null && place.reviewsCount !== undefined) {
    parts.push(`Reviews: ${place.reviewsCount}`);
  }
  if (place.permanentlyClosed) {
    parts.push('Status: Permanently Closed');
  } else if (place.temporarilyClosed) {
    parts.push('Status: Temporarily Closed');
  }
  return parts.join('. ');
}

function convertToGeoDirectoryRow(place: ApifyPlaceResult): GeoDirectoryRow {
  const fullAddress =
    place.address ||
    [place.street, place.city, place.state, place.postalCode].filter(Boolean).join(', ');

  const countryName = COUNTRY_CODE_MAP[place.countryCode || 'nz'] || 'New Zealand';

  return {
    post_title: place.title || 'Unknown',
    post_content: buildPostContent(place),
    post_status: 'publish',
    post_address: fullAddress,
    post_city: place.city || '',
    post_latitude: place.location?.lat ?? 0,
    post_longitude: place.location?.lng ?? 0,
    post_tags: (place.categories || []).join(','),
    post_category: place.categoryName || 'Mosques',
    post_phone: place.phones && place.phones.length > 0 ? place.phones[0] : '',
    post_website: place.website || '',
    post_zip: place.postalCode || '',
    post_country: countryName,
    post_region: place.state || '',
    post_featured_image: place.imageUrl || '',
    post_hours: formatOpeningHours(place.openingHours),
  };
}

const CSV_COLUMNS: (keyof GeoDirectoryRow)[] = [
  'post_title',
  'post_content',
  'post_status',
  'post_address',
  'post_city',
  'post_latitude',
  'post_longitude',
  'post_tags',
  'post_category',
  'post_phone',
  'post_website',
  'post_zip',
  'post_country',
  'post_region',
  'post_featured_image',
  'post_hours',
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { results, selectedIndices } = body as {
      results: ApifyPlaceResult[];
      selectedIndices?: number[];
    };

    if (!results || !Array.isArray(results) || results.length === 0) {
      return NextResponse.json(
        { success: false, csv: '', rowCount: 0, message: 'No results to convert' },
        { status: 400 }
      );
    }

    let filteredResults = results;
    if (selectedIndices && selectedIndices.length > 0) {
      filteredResults = selectedIndices
        .map((i) => results[i])
        .filter(Boolean);
    }

    // Deduplicate by placeId
    const seen = new Set<string>();
    const uniqueResults = filteredResults.filter((place) => {
      if (seen.has(place.placeId)) return false;
      seen.add(place.placeId);
      return true;
    });

    // Build CSV
    const header = CSV_COLUMNS.map(escapeCsvField).join(',');
    const rows = uniqueResults.map((place) => {
      const row = convertToGeoDirectoryRow(place);
      return CSV_COLUMNS.map((col) => {
        const value = row[col];
        if (typeof value === 'number') {
          return String(value);
        }
        return escapeCsvField(String(value));
      }).join(',');
    });

    const csv = [header, ...rows].join('\n');

    const result: ConvertResponse = {
      success: true,
      csv,
      rowCount: uniqueResults.length,
      message: `Converted ${uniqueResults.length} places to GeoDirectory CSV format`,
    };

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { success: false, csv: '', rowCount: 0, message },
      { status: 500 }
    );
  }
}
