"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Gauge,
  Info,
  MapPin,
  Medal,
  PieChart,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useStore } from "@/lib/store";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";

// ----- Local helpers ----------------------------------------------------------

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" as const },
  },
};

/** Compute per-place quality score (0-100) and the per-field flags. */
function placeQuality(p: Place) {
  const flags = {
    address: Boolean(p.address && p.address.trim()),
    phone: Boolean(p.phone && p.phone.trim()),
    website: Boolean(p.website && p.website.trim()),
    rating: typeof p.rating === "number" && p.rating > 0,
    openingHours:
      !!p.openingHours &&
      typeof p.openingHours === "object" &&
      Object.keys(p.openingHours).length > 0,
    coordinates:
      typeof p.latitude === "number" &&
      typeof p.longitude === "number" &&
      !Number.isNaN(p.latitude) &&
      !Number.isNaN(p.longitude),
    image: Boolean(p.imageUrl && p.imageUrl.trim()),
  };
  const score = Math.round(
    (Object.values(flags).filter(Boolean).length /
      Object.keys(flags).length) *
      100
  );
  return { flags, score };
}

/** Build conic-gradient stops for a CSS donut. */
function buildConicGradient(
  segments: { value: number; color: string }[]
): string {
  let acc = 0;
  const total = segments.reduce((s, x) => s + x.value, 0);
  if (total <= 0) return "var(--muted)";
  const stops: string[] = [];
  for (const seg of segments) {
    const start = (acc / total) * 360;
    acc += seg.value;
    const end = (acc / total) * 360;
    stops.push(`${seg.color} ${start}deg ${end}deg`);
  }
  return `conic-gradient(${stops.join(", ")})`;
}

function formatNumber(n: number): string {
  return n.toLocaleString(undefined, { maximumFractionDigits: 1 });
}

// ----- Empty state -----------------------------------------------------------

function EmptyDashboard() {
  const loadDemo = useStore((s) => s.loadDemo);
  const setActiveTab = useStore((s) => s.setActiveTab);
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <span
          aria-hidden="true"
          className="inline-flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm"
        >
          <BarChart3 className="size-8" />
        </span>
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold">No data to analyze yet</h3>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Run a Google Maps scrape or load the demo dataset to see rating
            distributions, regional comparisons, category breakdowns and a
            top-rated leaderboard here.
          </p>
        </div>
        <Button
          onClick={() => {
            loadDemo();
            setActiveTab("dashboard");
          }}
          className="bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
        >
          <Trophy className="size-4" />
          Load demo data
        </Button>
      </CardContent>
    </Card>
  );
}

// ----- Overview card ---------------------------------------------------------

interface OverviewCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  accent?: string;
}

function OverviewCard({
  icon,
  label,
  value,
  hint,
  accent = "from-primary to-chart-2",
}: OverviewCardProps) {
  return (
    <motion.div variants={itemVariants}>
      <Card className="h-full overflow-hidden">
        <CardContent className="flex items-start gap-3 p-5">
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-primary-foreground shadow-sm",
              accent
            )}
          >
            {icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            <p className="mt-0.5 truncate text-2xl font-semibold tabular-nums">
              {value}
            </p>
            {hint ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {hint}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ----- Charts ---------------------------------------------------------------

interface RatingBucket {
  bucket: string;
  count: number;
}

function ratingBuckets(places: Place[]): RatingBucket[] {
  const buckets: RatingBucket[] = [
    { bucket: "≤ 3.0", count: 0 },
    { bucket: "3.5", count: 0 },
    { bucket: "4.0", count: 0 },
    { bucket: "4.5", count: 0 },
    { bucket: "5.0", count: 0 },
  ];
  for (const p of places) {
    if (typeof p.rating !== "number" || p.rating <= 0) continue;
    if (p.rating <= 3) buckets[0].count += 1;
    else if (p.rating <= 3.5) buckets[1].count += 1;
    else if (p.rating <= 4) buckets[2].count += 1;
    else if (p.rating <= 4.5) buckets[3].count += 1;
    else buckets[4].count += 1;
  }
  return buckets;
}

function RatingDistributionChart({ data }: { data: RatingBucket[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--border)"
          vertical={false}
        />
        <XAxis
          dataKey="bucket"
          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--primary) 10%, transparent)" }}
          contentStyle={{
            background: "var(--popover)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            fontSize: 12,
            color: "var(--popover-foreground)",
          }}
          formatter={(value: number) => [`${value} places`, "Count"]}
        />
        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

interface RegionRow {
  region: string;
  count: number;
}

function topRegions(places: Place[], limit = 10): RegionRow[] {
  const map = new Map<string, number>();
  for (const p of places) {
    const key = (p.region || p.city || "Unknown").trim() || "Unknown";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function RegionalComparisonChart({ data }: { data: RegionRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 28)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--border)"
          horizontal={false}
        />
        <XAxis
          type="number"
          allowDecimals={false}
          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="region"
          width={110}
          tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--primary) 10%, transparent)" }}
          contentStyle={{
            background: "var(--popover)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            fontSize: 12,
            color: "var(--popover-foreground)",
          }}
          formatter={(value: number) => [`${value} places`, "Count"]}
        />
        <Bar dataKey="count" radius={[0, 6, 6, 0]} fill="var(--chart-2)" />
      </BarChart>
    </ResponsiveContainer>
  );
}

interface CategorySlice {
  name: string;
  value: number;
  color: string;
}

function topCategories(places: Place[], limit = 6): CategorySlice[] {
  const map = new Map<string, number>();
  for (const p of places) {
    if (!p.categories || p.categories.length === 0) continue;
    for (const c of p.categories) {
      const key = c.trim();
      if (!key) continue;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value], i) => ({
      name,
      value,
      color: CHART_COLORS[i % CHART_COLORS.length],
    }));
}

function CategoryDonut({ slices }: { slices: CategorySlice[] }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const gradient = buildConicGradient(slices);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div
        className="relative size-36 shrink-0 rounded-full"
        style={{
          background: total > 0 ? gradient : "var(--muted)",
          WebkitMask:
            "radial-gradient(circle, transparent 38px, black 39px, black 100%)",
          mask: "radial-gradient(circle, transparent 38px, black 39px, black 100%)",
        }}
        aria-label={`Top ${slices.length} categories donut chart`}
        role="img"
      />
      <ul className="grid w-full grid-cols-1 gap-1.5 text-sm">
        {slices.map((s) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
          return (
            <li
              key={s.name}
              className="flex items-center justify-between gap-2 rounded-md px-1 py-0.5"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ background: s.color }}
                />
                <span className="truncate text-foreground">{s.name}</span>
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {s.value} · {pct}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface QualityRow {
  field: string;
  pct: number;
  fill: string;
}

function qualityRows(places: Place[]): QualityRow[] {
  const fields: { key: string; label: string }[] = [
    { key: "address", label: "Address" },
    { key: "phone", label: "Phone" },
    { key: "website", label: "Website" },
    { key: "rating", label: "Rating" },
    { key: "openingHours", label: "Hours" },
    { key: "coordinates", label: "Coords" },
    { key: "image", label: "Image" },
  ];
  if (places.length === 0) {
    return fields.map((f, i) => ({
      field: f.label,
      pct: 0,
      fill: CHART_COLORS[i % CHART_COLORS.length],
    }));
  }
  const counts = new Map<string, number>();
  for (const p of places) {
    const q = placeQuality(p);
    (Object.keys(q.flags) as (keyof typeof q.flags)[]).forEach((k) => {
      if (q.flags[k]) counts.set(k, (counts.get(k) ?? 0) + 1);
    });
  }
  return fields.map((f, i) => ({
    field: f.label,
    pct: Math.round(((counts.get(f.key) ?? 0) / places.length) * 100),
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));
}

function DataQualityChart({ data }: { data: QualityRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <RadialBarChart
        innerRadius="22%"
        outerRadius="100%"
        barSize={9}
        data={data}
        startAngle={90}
        endAngle={-270}
      >
        <PolarAngleAxis
          type="number"
          domain={[0, 100]}
          angleAxisId={0}
          tick={false}
        />
        <RadialBar background={{ fill: "var(--muted)" }} dataKey="pct" cornerRadius={6}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.fill} />
          ))}
        </RadialBar>
        <Tooltip
          contentStyle={{
            background: "var(--popover)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            fontSize: 12,
            color: "var(--popover-foreground)",
          }}
          formatter={(value: number, _name, entry) => [
            `${value}% complete`,
            entry?.payload?.field ?? "",
          ]}
        />
      </RadialBarChart>
    </ResponsiveContainer>
  );
}

// ----- Leaderboard ----------------------------------------------------------

function StarRow({ rating }: { rating?: number }) {
  const r = typeof rating === "number" ? rating : 0;
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="size-3.5 fill-chart-5 text-chart-5" aria-hidden="true" />
      <span className="tabular-nums text-xs font-semibold text-foreground">
        {r > 0 ? r.toFixed(1) : "—"}
      </span>
    </span>
  );
}

function TopRatedLeaderboard({ places }: { places: Place[] }) {
  const top = [...places]
    .filter((p) => typeof p.rating === "number" && p.rating > 0)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 8);

  if (top.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">
        No rated places yet.
      </div>
    );
  }

  return (
    <ScrollArea className="max-h-96 rounded-lg">
      <ol className="space-y-2 pr-2">
        {top.map((p, i) => (
          <li
            key={p.id}
            className={cn(
              "flex items-center gap-3 rounded-lg border border-border/60 p-3 transition-colors hover:border-primary/40 hover:bg-accent/40",
              i === 0 && "border-chart-5/40 bg-chart-5/5"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums",
                i === 0 &&
                  "bg-gradient-to-br from-chart-5 to-primary text-primary-foreground",
                i === 1 && "bg-muted text-foreground",
                i === 2 && "bg-muted text-foreground",
                i > 2 && "bg-transparent text-muted-foreground"
              )}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{p.title}</p>
              <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                <MapPin className="size-3" aria-hidden="true" />
                {[p.city, p.region].filter(Boolean).join(", ") || "Unknown"}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <StarRow rating={p.rating} />
              {typeof p.reviewsCount === "number" && p.reviewsCount > 0 ? (
                <span className="text-[10px] text-muted-foreground">
                  {p.reviewsCount.toLocaleString()} reviews
                </span>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </ScrollArea>
  );
}

// ----- Main component -------------------------------------------------------

export function StatisticsDashboard() {
  const places = useStore((s) => s.places);

  if (places.length === 0) {
    return <EmptyDashboard />;
  }

  // Overview metrics
  const total = places.length;
  const rated = places.filter((p) => typeof p.rating === "number" && p.rating > 0);
  const avgRating =
    rated.length > 0
      ? rated.reduce((s, p) => s + (p.rating ?? 0), 0) / rated.length
      : 0;

  const regionCounts = new Map<string, number>();
  for (const p of places) {
    const k = (p.region || "Unknown").trim() || "Unknown";
    regionCounts.set(k, (regionCounts.get(k) ?? 0) + 1);
  }
  const regionEntries = Array.from(regionCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  );
  const topRegion = regionEntries[0]?.[0] ?? "—";
  const regionCount = regionCounts.size;

  const completeness =
    places.reduce((s, p) => s + placeQuality(p).score, 0) / places.length;

  // Charts data
  const buckets = ratingBuckets(places);
  const regions = topRegions(places, 10);
  const categories = topCategories(places, 6);
  const quality = qualityRows(places);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Overview cards */}
      <motion.div
        variants={containerVariants}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <OverviewCard
          icon={<Users className="size-5" />}
          label="Total places"
          value={total.toLocaleString()}
          hint={`${rated.length} with ratings`}
        />
        <OverviewCard
          icon={<Star className="size-5" />}
          label="Average rating"
          value={avgRating > 0 ? avgRating.toFixed(1) : "—"}
          hint={rated.length > 0 ? `from ${rated.length} places` : undefined}
          accent="from-chart-5 to-primary"
        />
        <OverviewCard
          icon={<MapPin className="size-5" />}
          label="Top region"
          value={topRegion}
          hint={`${regionEntries[0]?.[1] ?? 0} places`}
          accent="from-chart-2 to-primary"
        />
        <OverviewCard
          icon={<MapPin className="size-5" />}
          label="Regions covered"
          value={regionCount.toLocaleString()}
          hint="unique regions"
          accent="from-chart-3 to-chart-2"
        />
        <OverviewCard
          icon={<Gauge className="size-5" />}
          label="Data completeness"
          value={`${Math.round(completeness)}%`}
          hint="avg per-place quality score"
          accent="from-chart-4 to-chart-5"
        />
        <OverviewCard
          icon={<Medal className="size-5" />}
          label="Top-rated"
          value={
            rated.length > 0
              ? Math.max(...rated.map((p) => p.rating ?? 0)).toFixed(1)
              : "—"
          }
          hint={
            rated.length > 0
              ? rated.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0]?.title
              : undefined
          }
          accent="from-primary to-chart-5"
        />
      </motion.div>

      {/* Charts grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Rating distribution */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="size-4 text-primary" aria-hidden="true" />
                Rating distribution
              </CardTitle>
              <CardDescription>
                How places are spread across Google rating buckets.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RatingDistributionChart data={buckets} />
            </CardContent>
          </Card>
        </motion.div>

        {/* Regional comparison */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                Regional comparison
              </CardTitle>
              <CardDescription>
                Top {regions.length} regions by number of places.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RegionalComparisonChart data={regions} />
            </CardContent>
          </Card>
        </motion.div>

        {/* Category breakdown (CSS donut) */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <PieChart className="size-4 text-primary" aria-hidden="true" />
                Category breakdown
              </CardTitle>
              <CardDescription>
                Top {categories.length} categories across all places.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {categories.length > 0 ? (
                <CategoryDonut slices={categories} />
              ) : (
                <div className="flex h-36 items-center justify-center text-sm text-muted-foreground">
                  No category data.
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Data quality */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Gauge className="size-4 text-primary" aria-hidden="true" />
                Data quality
              </CardTitle>
              <CardDescription>
                Completeness of each field across the dataset.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DataQualityChart data={quality} />
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
                {quality.map((q) => (
                  <li key={q.field} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-sm"
                      style={{ background: q.fill }}
                    />
                    {q.field} · {q.pct}%
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Leaderboard */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="size-4 text-chart-5" aria-hidden="true" />
              Top-rated leaderboard
            </CardTitle>
            <CardDescription>
              The 8 highest-rated places in the current dataset.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TopRatedLeaderboard places={places} />
          </CardContent>
        </Card>
      </motion.div>

      {/* Footer hint */}
      <motion.div variants={itemVariants}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 px-4 py-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Info className="size-3.5 text-primary" aria-hidden="true" />
            Statistics update live as your dataset changes.
          </span>
          <Badge variant="outline" className="gap-1 text-xs">
            {total} places · {regionCount} regions · {formatNumber(avgRating)}★
          </Badge>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default StatisticsDashboard;
