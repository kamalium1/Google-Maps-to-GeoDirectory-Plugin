'use client';

import { Loader2, CheckCircle2, XCircle, ExternalLink, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { JobStatus, ResultStats } from '@/lib/types';

interface ScrapingProgressProps {
  jobStatus: JobStatus;
  statusMessage: string;
  progressValue: number;
  elapsedTime: number;
  runId: string;
  stats: ResultStats;
  onViewResults: () => void;
  onReset: () => void;
  formatTime: (seconds: number) => string;
}

export function ScrapingProgress({
  jobStatus,
  statusMessage,
  progressValue,
  elapsedTime,
  runId,
  stats,
  onViewResults,
  onReset,
  formatTime,
}: ScrapingProgressProps) {
  // Only show when relevant
  const isStarting = jobStatus === 'starting';
  const isRunning = jobStatus === 'running';
  const isPolling = jobStatus === 'polling';
  const isCompleted = jobStatus === 'completed' && stats.total > 0;
  const isError = jobStatus === 'error';

  if (!isStarting && !isRunning && !isPolling && !isCompleted && !isError) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Running/Starting/Polling status */}
      {(isStarting || isRunning || isPolling) && (
        <Card className="border-emerald-200/60 shadow-sm">
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">{statusMessage}</p>
                <p className="text-xs text-muted-foreground">
                  Elapsed: {formatTime(elapsedTime)} • Run ID: {runId || 'Starting...'}
                </p>
              </div>
              <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                {isStarting ? 'Starting' : 'Running'}
              </Badge>
            </div>
            <Progress value={progressValue} className="h-2" />
            <p className="text-xs text-muted-foreground text-center">
              Scraping typically takes 2-5 minutes depending on the number of results
            </p>
          </CardContent>
        </Card>
      )}

      {/* Completed status */}
      {isCompleted && (
        <Card className="border-emerald-200/60 shadow-sm bg-emerald-50/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              <div className="flex-1">
                <p className="font-medium text-sm">{statusMessage}</p>
                <p className="text-xs text-muted-foreground">
                  {stats.total} total places • {stats.withRatings} with ratings • {stats.withWebsites} with websites
                </p>
              </div>
              <Button onClick={onViewResults} variant="outline" size="sm" className="gap-1.5 border-emerald-200 text-emerald-700">
                View Results
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error status */}
      {isError && (
        <Card className="border-red-200 shadow-sm bg-red-50/30">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <XCircle className="h-8 w-8 text-red-600" />
              <div className="flex-1">
                <p className="font-medium text-sm text-red-800">{statusMessage}</p>
                <p className="text-xs text-red-600">Please check your API token and try again</p>
              </div>
              <Button onClick={onReset} variant="outline" size="sm" className="gap-1.5 border-red-200 text-red-700">
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
