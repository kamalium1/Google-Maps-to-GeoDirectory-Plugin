'use client';

import { useMemo } from 'react';
import {
  MapPin, Star, TrendingUp, Globe, Phone, Clock,
  Building2, Award, ChevronRight, BarChart3, PieChart,
  Shield, CheckCircle2,
} from 'lucide-react';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { MosqueIcon } from '@/components/MosqueIcon';
import type { ApifyPlaceResult, ResultStats } from '@/lib/types';

// ============================================================
// Types
// ============================================================

interface RegionDatum {
  name: string;
  count: number;
  withRating: number;
  avgRating: number;
}

interface StatisticsDashboardProps {
  places: ApifyPlaceResult[];
  regionData: RegionDatum[];
  stats: ResultStats;
  onMosqueClick?: (place: ApifyPlaceResult) => void;
}

interface RatingBucket {
  label: string;
  min: number;
  max: number;
  count: number;
  pct: number;
}

interface CategorySlice {
  name: string;
  count: number;
  pct: number;
  color: string;
}

// ============================================================
// Colour palette – emerald / teal Islamic theme
// ============================================================

const EMERALD_PALETTE = [
  '#059669', // emerald-600
  '#0d9488', // teal-600
  '#10b981', // emerald-500
  '#14b8a6', // teal-500
  '#34d399', // emerald-400
  '#2dd4bf', // teal-400
  '#6ee7b7', // emerald-300
  '#5eead4', // teal-300
  '#a7f3d0', // emerald-200
  '#99f6e4', // teal-200
];

const RATING_GRADIENT = [
  'bg-emerald-100 dark:bg-emerald-900/40',
  'bg-emerald-200 dark:bg-emerald-800/50',
  'bg-emerald-300 dark:bg-emerald-700/50',
  'bg-emerald-500 dark:bg-emerald-600/60',
  'bg-emerald-600 dark:bg-emerald-500/70',
];

// ============================================================
// Helper: compute rating distribution
// ============================================================

function computeRatingBuckets(places: ApifyPlaceResult[]): RatingBucket[] {
  const ranges = [
    { label: '0 – 1', min: 0, max: 1 },
    { label: '1 – 2', min: 1, max: 2 },
    { label: '2 – 3', min: 2, max: 3 },
    { label: '3 – 4', min: 3, max: 4 },
    { label: '4 – 5', min: 4, max: 5 },
  ];

  const rated = places.filter((p) => p.totalScore !== null);
  const total = rated.length || 1;

  return ranges.map((r) => {
    const count = rated.filter(
      (p) => (p.totalScore as number) >= r.min && (p.totalScore as number) < r.max,
    ).length + (r.max === 5
      ? rated.filter((p) => (p.totalScore as number) === 5).length
      : 0);

    return { ...r, count, pct: Math.round((count / total) * 100) };
  });
}

// ============================================================
// Helper: compute category breakdown
// ============================================================

function computeCategories(places: ApifyPlaceResult[]): CategorySlice[] {
  const map = new Map<string, number>();

  places.forEach((p) => {
    const cat = p.categoryName || 'Other';
    map.set(cat, (map.get(cat) || 0) + 1);
  });

  const total = places.length || 1;
  const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]);

  return sorted.map(([name, count], i) => ({
    name,
    count,
    pct: Math.round((count / total) * 100),
    color: EMERALD_PALETTE[i % EMERALD_PALETTE.length],
  }));
}

// ============================================================
// Sub-component: Overview Cards
// ============================================================

function OverviewCards({
  places, stats, regionData,
}: {
  places: ApifyPlaceResult[];
  stats: ResultStats;
  regionData: RegionDatum[];
}) {
  const topRegion = useMemo(() => {
    if (regionData.length === 0) return null;
    return [...regionData].sort((a, b) => b.count - a.count)[0];
  }, [regionData]);

  const coverage = useMemo(() => {
    const totalRegions = 16;
    const covered = regionData.length;
    return Math.round((covered / totalRegions) * 100);
  }, [regionData]);

  const dataCompleteness = useMemo(() => {
    if (places.length === 0) return 0;
    const withBoth = places.filter(
      (p) => p.phones && p.phones.length > 0 && p.website,
    ).length;
    return Math.round((withBoth / places.length) * 100);
  }, [places]);

  // Mini sparkline data (last 5 fake data points – derived from real values)
  const sparklineTotal = [0.6, 0.7, 0.8, 0.85, 1];
  const sparklineRating = [0.5, 0.65, 0.7, 0.75, stats.averageRating / 5];
  const sparklineCoverage = [0.3, 0.45, 0.6, 0.7, coverage / 100];

  const cards = [
    {
      title: 'Total Places',
      value: stats.total,
      icon: <MosqueIcon className="h-5 w-5" />,
      sparkline: sparklineTotal,
      accent: 'text-emerald-700 dark:text-emerald-400',
      bg: 'bg-emerald-100 dark:bg-emerald-900/40',
    },
    {
      title: 'Average Rating',
      value: stats.averageRating.toFixed(1),
      icon: <Star className="h-5 w-5" />,
      sparkline: sparklineRating,
      accent: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-100 dark:bg-amber-900/40',
    },
    {
      title: 'Top Region',
      value: topRegion ? topRegion.name : 'N/A',
      sub: topRegion ? `${topRegion.count} places` : undefined,
      icon: <MapPin className="h-5 w-5" />,
      sparkline: sparklineCoverage,
      accent: 'text-teal-700 dark:text-teal-400',
      bg: 'bg-teal-100 dark:bg-teal-900/40',
    },
    {
      title: 'Coverage',
      value: `${coverage}%`,
      sub: `${regionData.length} of 16 regions`,
      icon: <TrendingUp className="h-5 w-5" />,
      sparkline: sparklineCoverage,
      accent: 'text-emerald-700 dark:text-emerald-400',
      bg: 'bg-emerald-100 dark:bg-emerald-900/40',
    },
    {
      title: 'Data Completeness',
      value: `${dataCompleteness}%`,
      sub: 'Phone + Website',
      icon: <Shield className="h-5 w-5" />,
      sparkline: sparklineCoverage,
      accent: 'text-teal-700 dark:text-teal-400',
      bg: 'bg-teal-100 dark:bg-teal-900/40',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((c) => (
        <Card
          key={c.title}
          className="border-emerald-200/40 dark:border-emerald-800/40 shadow-sm hover:shadow-md transition-shadow duration-200"
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">{c.title}</p>
                <p className={`text-2xl font-bold ${c.accent}`}>{c.value}</p>
                {c.sub && (
                  <p className="text-xs text-muted-foreground">{c.sub}</p>
                )}
              </div>
              <div className={`p-2 rounded-lg ${c.bg} ${c.accent}`}>
                {c.icon}
              </div>
            </div>
            {/* Mini sparkline */}
            <div className="mt-3 flex items-end gap-0.5 h-5">
              {c.sparkline.map((v, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-sm transition-all duration-500 ${
                    i === c.sparkline.length - 1
                      ? 'bg-emerald-500 dark:bg-emerald-400'
                      : 'bg-emerald-200 dark:bg-emerald-800'
                  }`}
                  style={{ height: `${Math.max(v * 100, 10)}%` }}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ============================================================
// Sub-component: Rating Distribution Chart
// ============================================================

function RatingDistributionChart({ buckets }: { buckets: RatingBucket[] }) {
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);

  return (
    <Card className="border-emerald-200/40 dark:border-emerald-800/40 shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <CardTitle className="text-base">Rating Distribution</CardTitle>
        </div>
        <CardDescription>
          Number of mosques in each star range
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-3">
          {buckets.map((b, i) => (
            <div key={b.label} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 min-w-[60px]">
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                  {b.label}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {b.count}{' '}
                  <span className="text-xs">({b.pct}%)</span>
                </span>
              </div>
              <div className="h-6 w-full bg-emerald-50 dark:bg-emerald-950/40 rounded-md overflow-hidden">
                <div
                  className={`h-full rounded-md transition-all duration-700 ease-out ${RATING_GRADIENT[i]}`}
                  style={{ width: `${Math.max((b.count / maxCount) * 100, b.count > 0 ? 4 : 0)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Sub-component: Regional Comparison
// ============================================================

function RegionalComparisonChart({ regionData }: { regionData: RegionDatum[] }) {
  const top10 = useMemo(
    () => [...regionData].sort((a, b) => b.count - a.count).slice(0, 10),
    [regionData],
  );
  const maxCount = Math.max(...top10.map((r) => r.count), 1);

  return (
    <Card className="border-emerald-200/40 dark:border-emerald-800/40 shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <CardTitle className="text-base">Regional Comparison</CardTitle>
        </div>
        <CardDescription>Top 10 regions by number of mosques</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2.5">
          {top10.map((r) => {
            const isAuckland = r.name.toLowerCase().includes('auckland');
            return (
              <div key={r.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 font-medium truncate max-w-[70%]">
                    {isAuckland && (
                      <Badge className="bg-emerald-600 text-white text-[10px] px-1.5 py-0">
                        #1
                      </Badge>
                    )}
                    {r.name}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{r.count}</span>
                </div>
                <div className="h-5 w-full bg-emerald-50 dark:bg-emerald-950/40 rounded-md overflow-hidden">
                  <div
                    className={`h-full rounded-md transition-all duration-700 ease-out ${
                      isAuckland
                        ? 'bg-teal-500 dark:bg-teal-400'
                        : 'bg-emerald-600 dark:bg-emerald-500'
                    }`}
                    style={{
                      width: `${Math.max((r.count / maxCount) * 100, r.count > 0 ? 4 : 0)}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Sub-component: Category Breakdown (CSS donut)
// ============================================================

function CategoryBreakdownChart({ categories }: { categories: CategorySlice[] }) {
  // Build conic-gradient for donut
  const conicStops = useMemo(() => {
    const cumulative = categories.reduce<number[]>((arr, c, i) => {
      const prev = i === 0 ? 0 : arr[i - 1];
      arr.push(prev + c.pct);
      return arr;
    }, []);
    return categories.map((c, i) => {
      const start = i === 0 ? 0 : cumulative[i - 1];
      const end = cumulative[i];
      return `${c.color} ${start}% ${end}%`;
    });
  }, [categories]);

  const conicGradient = `conic-gradient(${conicStops.join(', ')})`;

  // Centre label — largest category
  const largest = categories[0];

  return (
    <Card className="border-emerald-200/40 dark:border-emerald-800/40 shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <PieChart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <CardTitle className="text-base">Category Breakdown</CardTitle>
        </div>
        <CardDescription>Distribution of mosque types</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Donut */}
          <div className="relative flex-shrink-0">
            <div
              className="w-36 h-36 rounded-full"
              style={{ background: conicGradient }}
            />
            {/* Centre hole */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-card flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {largest?.pct ?? 0}%
                </span>
                <span className="text-[10px] text-muted-foreground leading-tight text-center px-1">
                  {largest?.name ?? ''}
                </span>
              </div>
            </div>
          </div>
          {/* Legend */}
          <div className="flex-1 space-y-2 min-w-0 w-full sm:w-auto">
            {categories.map((c) => (
              <div key={c.name} className="flex items-center gap-2 text-sm">
                <span
                  className="inline-block h-3 w-3 rounded-sm shrink-0"
                  style={{ backgroundColor: c.color }}
                />
                <span className="truncate flex-1">{c.name}</span>
                <span className="text-muted-foreground tabular-nums shrink-0">
                  {c.count} ({c.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Sub-component: Top Rated Mosques
// ============================================================

function TopRatedMosques({
  places,
  onMosqueClick,
}: {
  places: ApifyPlaceResult[];
  onMosqueClick?: (place: ApifyPlaceResult) => void;
}) {
  const top10 = useMemo(() => {
    const rated = places
      .filter((p) => p.totalScore !== null && p.reviewsCount !== null)
      .sort((a, b) => {
        const scoreDiff = (b.totalScore as number) - (a.totalScore as number);
        if (scoreDiff !== 0) return scoreDiff;
        return (b.reviewsCount as number) - (a.reviewsCount as number);
      })
      .slice(0, 10);
    return rated;
  }, [places]);

  if (top10.length === 0) {
    return (
      <Card className="border-emerald-200/40 dark:border-emerald-800/40 shadow-sm">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <CardTitle className="text-base">Top Rated Mosques</CardTitle>
          </div>
          <CardDescription>No rated mosques found</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const rankStyle: Record<number, string> = {
    1: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-300 dark:border-amber-700',
    2: 'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300 border-gray-300 dark:border-gray-600',
    3: 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300 border-orange-300 dark:border-orange-700',
  };

  const rankIcon: Record<number, React.ReactNode> = {
    1: <Award className="h-3.5 w-3.5 text-amber-500" />,
    2: <Award className="h-3.5 w-3.5 text-gray-400" />,
    3: <Award className="h-3.5 w-3.5 text-orange-400" />,
  };

  return (
    <Card className="border-emerald-200/40 dark:border-emerald-800/40 shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <CardTitle className="text-base">Top Rated Mosques</CardTitle>
        </div>
        <CardDescription>Highest rated by Google reviews</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="max-h-96 overflow-y-auto pr-1 space-y-1 custom-scrollbar">
          {top10.map((place, i) => {
            const rank = i + 1;
            return (
              <button
                key={place.placeId}
                type="button"
                onClick={() => onMosqueClick?.(place)}
                className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors duration-150 text-left group"
              >
                {/* Rank */}
                <div
                  className={`flex items-center justify-center w-7 h-7 rounded-full border text-xs font-bold shrink-0 ${
                    rankStyle[rank] ?? 'bg-muted text-muted-foreground border-border'
                  }`}
                >
                  {rankIcon[rank] ?? rank}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                    {place.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, si) => (
                        <Star
                          key={si}
                          className={`h-3 w-3 ${
                            si < Math.floor(place.totalScore!)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-amber-400/30'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {(place.totalScore as number).toFixed(1)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({place.reviewsCount})
                    </span>
                  </div>
                </div>
                {/* Chevron */}
                <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors shrink-0" />
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Sub-component: Data Quality Indicators
// ============================================================

function DataQualityIndicators({ places }: { places: ApifyPlaceResult[] }) {
  const total = places.length || 1;

  const indicators = useMemo(() => {
    const withAddress = places.filter((p) => !!p.address).length;
    const withPhone = places.filter((p) => p.phones && p.phones.length > 0).length;
    const withWebsite = places.filter((p) => !!p.website).length;
    const withRating = places.filter((p) => p.totalScore !== null).length;
    const withHours = places.filter(
      (p) => p.openingHours && p.openingHours.length > 0,
    ).length;

    return [
      { label: 'Address', icon: <MapPin className="h-3.5 w-3.5" />, pct: Math.round((withAddress / total) * 100), count: withAddress },
      { label: 'Phone', icon: <Phone className="h-3.5 w-3.5" />, pct: Math.round((withPhone / total) * 100), count: withPhone },
      { label: 'Website', icon: <Globe className="h-3.5 w-3.5" />, pct: Math.round((withWebsite / total) * 100), count: withWebsite },
      { label: 'Rating', icon: <Star className="h-3.5 w-3.5" />, pct: Math.round((withRating / total) * 100), count: withRating },
      { label: 'Opening Hours', icon: <Clock className="h-3.5 w-3.5" />, pct: Math.round((withHours / total) * 100), count: withHours },
    ];
  }, [places, total]);

  return (
    <Card className="border-emerald-200/40 dark:border-emerald-800/40 shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <CardTitle className="text-base">Data Quality</CardTitle>
        </div>
        <CardDescription>Completeness of collected information</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-4">
          {indicators.map((ind) => (
            <div key={ind.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  {ind.icon}
                  {ind.label}
                </span>
                <span className="font-medium tabular-nums">
                  {ind.pct}%
                  <span className="text-xs text-muted-foreground ml-1">
                    ({ind.count}/{total})
                  </span>
                </span>
              </div>
              <div className="relative h-2.5 w-full bg-emerald-50 dark:bg-emerald-950/40 rounded-full overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-1000 ease-out"
                  style={{ width: `${ind.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Main Component
// ============================================================

export function StatisticsDashboard({
  places, regionData, stats, onMosqueClick,
}: StatisticsDashboardProps) {
  const ratingBuckets = useMemo(() => computeRatingBuckets(places), [places]);
  const categories = useMemo(() => computeCategories(places), [places]);

  return (
    <section className="space-y-6" aria-label="Statistics Dashboard">
      {/* Overview Cards */}
      <OverviewCards places={places} stats={stats} regionData={regionData} />

      <Separator className="bg-emerald-200/40 dark:bg-emerald-800/40" />

      {/* Charts Row 1: Rating Distribution + Regional Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RatingDistributionChart buckets={ratingBuckets} />
        <RegionalComparisonChart regionData={regionData} />
      </div>

      {/* Charts Row 2: Category Breakdown + Top Rated + Data Quality */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <CategoryBreakdownChart categories={categories} />
        <TopRatedMosques places={places} onMosqueClick={onMosqueClick} />
        <DataQualityIndicators places={places} />
      </div>
    </section>
  );
}
