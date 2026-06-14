import { NextRequest, NextResponse } from 'next/server';
import type { ApifyInput, ScrapeResponse } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { apiToken, searchTerms, location, maxResults, countryCode, language, scrapeDetail } = body;

    if (!apiToken || !searchTerms || !location) {
      return NextResponse.json(
        { success: false, runId: '', message: 'Missing required fields: apiToken, searchTerms, location' },
        { status: 400 }
      );
    }

    const searchStringsArray = searchTerms
      .split(',')
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0);

    const apifyInput: ApifyInput = {
      searchStringsArray,
      locationQuery: location,
      maxCrawledPlacesPerSearch: maxResults || 999,
      language: language || 'en',
      countryCode: countryCode || 'nz',
      scrapePlaceDetailPage: scrapeDetail || false,
      maxReviews: 0,
    };

    const response = await fetch(
      `https://api.apify.com/v2/acts/compass~crawler-google-places/runs?token=${apiToken}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apifyInput),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Apify API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorText);
        errorMessage = errorJson.error?.message || errorMessage;
      } catch {
        // use default error message
      }
      return NextResponse.json(
        { success: false, runId: '', message: errorMessage },
        { status: response.status }
      );
    }

    const data = await response.json();
    const runId = data?.data?.id;

    if (!runId) {
      return NextResponse.json(
        { success: false, runId: '', message: 'No run ID returned from Apify' },
        { status: 500 }
      );
    }

    const result: ScrapeResponse = {
      success: true,
      runId,
      message: 'Scraping job started successfully',
    };

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { success: false, runId: '', message },
      { status: 500 }
    );
  }
}
