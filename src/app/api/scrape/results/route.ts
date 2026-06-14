import { NextRequest, NextResponse } from 'next/server';
import type { ApifyPlaceResult, ScrapeResultsResponse } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const datasetId = searchParams.get('datasetId');
    const apiToken = searchParams.get('apiToken');

    if (!datasetId || !apiToken) {
      return NextResponse.json(
        { success: false, data: [], count: 0, message: 'Missing required params: datasetId, apiToken' },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://api.apify.com/v2/datasets/${datasetId}/items?token=${apiToken}&clean=true&format=json`,
      { method: 'GET' }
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
        { success: false, data: [], count: 0, message: errorMessage },
        { status: response.status }
      );
    }

    const data: ApifyPlaceResult[] = await response.json();

    const result: ScrapeResultsResponse = {
      success: true,
      data,
      count: data.length,
      message: `Retrieved ${data.length} results`,
    };

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { success: false, data: [], count: 0, message },
      { status: 500 }
    );
  }
}
