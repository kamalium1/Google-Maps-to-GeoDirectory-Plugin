"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CalendarDays,
  Compass,
  CloudSun,
  Moon,
  Sun,
  Sunrise,
  Sunset,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PrayerTimesProps {
  lat: number;
  lng: number;
  placeName?: string;
}

interface Timings {
  Fajr?: string;
  Sunrise?: string;
  Dhuhr?: string;
  Asr?: string;
  Sunset?: string;
  Maghrib?: string;
  Isha?: string;
  [k: string]: string | undefined;
}

interface HijriDate {
  date?: string;
  day?: string;
  month?: { number?: number; en?: string; ar?: string };
  year?: string;
  weekday?: { en?: string; ar?: string };
}

interface GregorianDate {
  date?: string;
  day?: string;
  month?: { number?: number; en?: string };
  year?: string;
  weekday?: { en?: string };
}

interface PrayerApiResponse {
  timings?: Timings;
  date?: {
    gregorian?: GregorianDate;
    hijri?: HijriDate;
  };
  meta?: { timezone?: string; method?: { name?: string } };
}

// Kaaba coordinates (Makkah).
const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

/** Great-circle initial bearing (degrees, 0-360) from point A to B. */
function qiblaBearing(lat: number, lng: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLambda = toRad(KAABA_LNG - lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const theta = Math.atan2(y, x);
  return (toDeg(theta) + 360) % 360;
}

/** Strip a trailing " (TZ)" suffix the Aladhan API appends. */
function cleanTime(value: string | undefined): string {
  if (!value) return "—";
  // "05:23 (NZDT)" → "05:23"
  const m = value.match(/^(\d{1,2}:\d{2})/);
  return m ? m[1] : value;
}

const PRAYERS: {
  key: keyof Timings;
  label: string;
  icon: typeof Sunrise;
  accent: string;
}[] = [
  {
    key: "Fajr",
    label: "Fajr",
    icon: Sunrise,
    accent: "from-chart-4 to-chart-5",
  },
  {
    key: "Dhuhr",
    label: "Dhuhr",
    icon: Sun,
    accent: "from-chart-5 to-primary",
  },
  {
    key: "Asr",
    label: "Asr",
    icon: CloudSun,
    accent: "from-primary to-chart-2",
  },
  {
    key: "Maghrib",
    label: "Maghrib",
    icon: Sunset,
    accent: "from-chart-2 to-chart-5",
  },
  {
    key: "Isha",
    label: "Isha",
    icon: Moon,
    accent: "from-chart-3 to-chart-2",
  },
];

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="shimmer h-5 w-40 rounded-md" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="shimmer h-24 rounded-lg border border-border/60"
          />
        ))}
      </div>
      <div className="shimmer mx-auto h-40 w-40 rounded-full" />
    </div>
  );
}

function QiblaCompass({ bearing }: { bearing: number }) {
  // Compass rose: N at top. Needle points to Qibla (bearing degrees CW).
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative size-40">
        <svg
          viewBox="0 0 200 200"
          className="size-full"
          role="img"
          aria-label={`Qibla direction: ${Math.round(bearing)} degrees from North`}
        >
          {/* Outer ring */}
          <circle
            cx="100"
            cy="100"
            r="94"
            fill="none"
            stroke="var(--border)"
            strokeWidth="2"
          />
          <circle
            cx="100"
            cy="100"
            r="86"
            fill="color-mix(in oklch, var(--primary) 6%, var(--card))"
            stroke="var(--border)"
            strokeWidth="1"
          />
          {/* Cardinal ticks & labels */}
          {[
            { label: "N", x: 100, y: 18 },
            { label: "E", x: 182, y: 105 },
            { label: "S", x: 100, y: 192 },
            { label: "W", x: 18, y: 105 },
          ].map((c) => (
            <g key={c.label}>
              <text
                x={c.x}
                y={c.y}
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                fill={
                  c.label === "N"
                    ? "var(--chart-5)"
                    : "var(--muted-foreground)"
                }
              >
                {c.label}
              </text>
            </g>
          ))}
          {/* Minor ticks every 30° */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const x1 = 100 + Math.sin(angle) * 78;
            const y1 = 100 - Math.cos(angle) * 78;
            const x2 = 100 + Math.sin(angle) * 86;
            const y2 = 100 - Math.cos(angle) * 86;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--border)"
                strokeWidth="1.5"
              />
            );
          })}
          {/* Kaaba marker at the centre */}
          <circle
            cx="100"
            cy="100"
            r="6"
            fill="var(--card)"
            stroke="var(--primary)"
            strokeWidth="1.5"
          />
          <text
            x="100"
            y="104"
            textAnchor="middle"
            fontSize="7"
            fill="var(--primary)"
            fontWeight="700"
          >
            ﷽
          </text>
        </svg>

        {/* Rotating needle (framer-motion) */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          initial={false}
          animate={{ rotate: bearing }}
          transition={{ type: "spring", stiffness: 70, damping: 18 }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 200 200" className="size-full">
            <defs>
              <linearGradient id="qibla-needle" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.72 0.18 40)" />
                <stop offset="100%" stopColor="oklch(0.55 0.14 162)" />
              </linearGradient>
            </defs>
            {/* Arrow from centre pointing up (N); rotation handles the rest */}
            <path
              d="M100 22 L110 100 L100 92 L90 100 Z"
              fill="url(#qibla-needle)"
              stroke="white"
              strokeWidth="1.2"
            />
            <circle cx="100" cy="100" r="3" fill="var(--primary)" />
          </svg>
        </motion.div>
      </div>

      <div className="text-center">
        <p className="text-2xl font-bold tabular-nums text-foreground">
          {Math.round(bearing)}°
        </p>
        <p className="text-xs text-muted-foreground">from true North</p>
      </div>
    </div>
  );
}

export function PrayerTimes({ lat, lng, placeName }: PrayerTimesProps) {
  const [data, setData] = React.useState<PrayerApiResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let canceled = false;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    fetch(
      `/api/prayer-times?lat=${encodeURIComponent(
        lat
      )}&lng=${encodeURIComponent(lng)}`,
      { signal: ctrl.signal }
    )
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(
            `Failed to load prayer times (${res.status})${
              text ? `: ${text.slice(0, 200)}` : ""
            }`
          );
        }
        return res.json() as Promise<PrayerApiResponse>;
      })
      .then((json) => {
        if (canceled) return;
        setData(json);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (canceled || (err as { name?: string })?.name === "AbortError")
          return;
        setError(err instanceof Error ? err.message : "Unknown error");
        setLoading(false);
      });
    return () => {
      canceled = true;
      ctrl.abort();
    };
  }, [lat, lng]);

  const bearing = React.useMemo(() => qiblaBearing(lat, lng), [lat, lng]);

  const hijri = data?.date?.hijri;
  const greg = data?.date?.gregorian;
  const hijriText = hijri
    ? `${hijri.day ?? ""} ${hijri.month?.en ?? ""} ${hijri.year ?? ""}`.trim()
    : null;
  const gregText = greg
    ? `${greg.weekday?.en ?? ""}, ${greg.day ?? ""} ${greg.month?.en ?? ""} ${greg.year ?? ""}`.trim()
    : null;

  const timezone = data?.meta?.timezone;
  const method = data?.meta?.method?.name;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Compass className="size-4 text-primary" aria-hidden="true" />
          Prayer times &amp; Qibla
          {placeName ? (
            <span className="truncate text-sm font-normal text-muted-foreground">
              · {placeName}
            </span>
          ) : null}
        </CardTitle>
        <CardDescription>
          Daily ṣalāh schedule and the direction of the Kaaba from this place.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton />
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <AlertCircle
              className="size-8 text-destructive"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">Couldn&apos;t load prayer times</p>
            <p className="max-w-sm text-xs text-muted-foreground">{error}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Date row */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
                {hijriText ?? "Hijri date unavailable"}
              </span>
              <span className="text-muted-foreground">
                {gregText ?? ""}
                {timezone ? ` · ${timezone}` : ""}
              </span>
            </div>

            {/* Prayer cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {PRAYERS.map((p) => {
                const Icon = p.icon;
                const value = cleanTime(data?.timings?.[p.key]);
                return (
                  <div
                    key={p.key}
                    className="flex flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-card p-3 text-center"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex size-9 items-center justify-center rounded-full bg-gradient-to-br text-primary-foreground shadow-sm",
                        p.accent
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {p.label}
                    </p>
                    <p className="text-lg font-bold tabular-nums text-foreground">
                      {value}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Qibla compass */}
            <div className="grid grid-cols-1 items-center gap-4 rounded-lg border border-border/60 bg-muted/30 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-6">
              <QiblaCompass bearing={bearing} />
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-foreground">
                  Qibla direction
                </h4>
                <p className="text-xs text-muted-foreground">
                  Face <span className="font-semibold text-foreground">{compassLabel(bearing)}</span>{" "}
                  (<span className="tabular-nums">{Math.round(bearing)}°</span> from
                  true North) to pray towards the Kaaba in Makkah.
                </p>
                <p className="text-xs text-muted-foreground">
                  Computed with the great-circle initial bearing formula from
                  this place&apos;s coordinates to the Kaaba
                  (21.4225°N, 39.8262°E).
                </p>
                {method ? (
                  <p className="text-[10px] text-muted-foreground">
                    Calculation method: {method}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Convert a bearing (deg) to a 16-point compass label. */
function compassLabel(bearing: number): string {
  const dirs = [
    "North",
    "NNE",
    "NE",
    "ENE",
    "East",
    "ESE",
    "SE",
    "SSE",
    "South",
    "SSW",
    "SW",
    "WSW",
    "West",
    "WNW",
    "NW",
    "NNW",
  ];
  const idx = Math.round(bearing / 22.5) % 16;
  return dirs[idx]!;
}

export default PrayerTimes;
