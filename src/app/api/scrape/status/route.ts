import { NextRequest, NextResponse } from 'next/server';
import type { ScrapeStatusResponse } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const runId = searchParams.get('runId');
    const apiToken = searchParams.get('apiToken');

    if (!runId || !apiToken) {
      return NextResponse.json(
        { success: false, status: 'FAILED' as const, message: 'Missing required params: runId, apiToken' },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://api.apify.com/v2/actor-runs/${runId}?token=${apiToken}`,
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
        { success: false, status: 'FAILED' as const, message: errorMessage },
        { status: response.status }
      );
    }

    const data = await response.json();
    const runData = data?.data;
    const status = runData?.status;
    const datasetId = runData?.defaultDatasetId;
    const stats = runData?.stats;

    const result: ScrapeStatusResponse = {
      success: true,
      status: status || 'RUNNING',
      datasetId: datasetId || undefined,
      message: `Job status: ${status}`,
      stats: stats
        ? {
            inputCount: stats.inputCount || 0,
            outputCount: stats.outputCount || 0,
            durationMillis: stats.durationMillis || 0,
          }
        : undefined,
    };

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { success: false, status: 'FAILED' as const, message },
      { status: 500 }
    );
  }
}
