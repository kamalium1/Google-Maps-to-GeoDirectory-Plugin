'use client';

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Full-page loading skeleton that mirrors the Results tab layout:
 *  - 7 stat cards
 *  - Filter bar
 *  - 5 table rows with varying column widths
 */
export function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* ── Stats Cards Skeleton (7 cards) ────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={`stat-${i}`}
            className="rounded-lg border border-emerald-200/30 p-3 space-y-2"
          >
            <Skeleton className="h-7 w-12 mx-auto shimmer" />
            <Skeleton className="h-3 w-16 mx-auto shimmer" />
          </div>
        ))}
      </div>

      {/* ── Filter Bar Skeleton ───────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-9 w-48 shimmer" />
        <Skeleton className="h-9 w-32 shimmer" />
        <Skeleton className="h-9 w-28 shimmer" />
        <div className="flex-1" />
        <Skeleton className="h-9 w-24 shimmer" />
        <Skeleton className="h-9 w-24 shimmer" />
      </div>

      {/* ── Region Badges Skeleton ────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={`badge-${i}`} className="h-7 w-20 rounded-full shimmer" />
        ))}
      </div>

      {/* ── Table Skeleton (5 rows) ───────────────────────────────── */}
      <div className="rounded-lg border overflow-hidden">
        {/* Table header */}
        <div className="bg-muted/50 flex gap-4 px-4 py-3">
          <Skeleton className="h-4 w-6 shimmer" />
          <Skeleton className="h-4 w-40 shimmer" />
          <Skeleton className="h-4 w-24 shimmer" />
          <Skeleton className="h-4 w-16 shimmer" />
          <Skeleton className="h-4 w-20 shimmer" />
          <Skeleton className="h-4 w-32 shimmer" />
          <Skeleton className="h-4 w-16 shimmer" />
        </div>
        {/* Table rows */}
        {Array.from({ length: 5 }).map((_, rowIdx) => (
          <div
            key={`row-${rowIdx}`}
            className="flex items-center gap-4 px-4 py-3 border-t"
          >
            <Skeleton className="h-4 w-6 shimmer" />
            {/* Name column – varies width per row for realism */}
            <Skeleton
              className="h-4 shimmer"
              style={{ width: `${120 + ((rowIdx * 37) % 80)}px` }}
            />
            <Skeleton className="h-4 w-24 shimmer" />
            <Skeleton className="h-4 w-16 shimmer" />
            <Skeleton
              className="h-4 shimmer"
              style={{ width: `${50 + ((rowIdx * 23) % 40)}px` }}
            />
            <Skeleton className="h-4 w-32 shimmer" />
            <Skeleton className="h-4 w-16 shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}
