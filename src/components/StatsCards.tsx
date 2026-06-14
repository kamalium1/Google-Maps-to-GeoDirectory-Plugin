'use client';

import { Card, CardContent } from '@/components/ui/card';
import type { ResultStats } from '@/lib/types';

interface StatsCardsProps {
  stats: ResultStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
      <Card className="border-emerald-200/40 shadow-sm">
        <CardContent className="p-3 text-center">
          <p className="text-2xl font-bold text-emerald-700">{stats.total}</p>
          <p className="text-xs text-muted-foreground">Total Places</p>
        </CardContent>
      </Card>
      <Card className="border-emerald-200/40 shadow-sm">
        <CardContent className="p-3 text-center">
          <p className="text-2xl font-bold text-emerald-700">{stats.withRatings}</p>
          <p className="text-xs text-muted-foreground">With Ratings</p>
        </CardContent>
      </Card>
      <Card className="border-emerald-200/40 shadow-sm">
        <CardContent className="p-3 text-center">
          <p className="text-2xl font-bold text-emerald-700">{stats.averageRating}</p>
          <p className="text-xs text-muted-foreground">Avg Rating</p>
        </CardContent>
      </Card>
      <Card className="border-emerald-200/40 shadow-sm">
        <CardContent className="p-3 text-center">
          <p className="text-2xl font-bold text-emerald-700">{stats.withWebsites}</p>
          <p className="text-xs text-muted-foreground">Websites</p>
        </CardContent>
      </Card>
      <Card className="border-emerald-200/40 shadow-sm">
        <CardContent className="p-3 text-center">
          <p className="text-2xl font-bold text-emerald-700">{stats.withPhones}</p>
          <p className="text-xs text-muted-foreground">Phones</p>
        </CardContent>
      </Card>
      <Card className="border-red-200/40 shadow-sm">
        <CardContent className="p-3 text-center">
          <p className="text-2xl font-bold text-red-600">{stats.permanentlyClosed}</p>
          <p className="text-xs text-muted-foreground">Perm. Closed</p>
        </CardContent>
      </Card>
      <Card className="border-amber-200/40 shadow-sm">
        <CardContent className="p-3 text-center">
          <p className="text-2xl font-bold text-amber-600">{stats.temporarilyClosed}</p>
          <p className="text-xs text-muted-foreground">Temp. Closed</p>
        </CardContent>
      </Card>
    </div>
  );
}
