'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock, Navigation } from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PrayerTimesProps {
  latitude: number;
  longitude: number;
  locationName?: string;
}

interface Timings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  Imsak: string;
}

interface AladhanResponse {
  code: number;
  status: string;
  data: {
    timings: Record<string, string>;
    date: {
      readable: string;
      hijri: { date: string; month: { en: string }; year: string };
    };
    meta: { method: { name: string } };
  };
}

type PrayerKey = keyof Timings;

interface PrayerRow {
  key: PrayerKey;
  label: string;
  time: string;
}

const PRAYER_ORDER: PrayerKey[] = [
  'Imsak',
  'Fajr',
  'Sunrise',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

const PRAYER_LABELS: Record<PrayerKey, string> = {
  Imsak: 'Imsak',
  Fajr: 'Fajr',
  Sunrise: 'Sunrise',
  Dhuhr: 'Dhuhr',
  Asr: 'Asr',
  Maghrib: 'Maghrib',
  Isha: 'Isha',
};

// Prayers that are actual obligatory prayers (not Sunrise or Imsak)
const OBLIGATORY_PRAYERS: PrayerKey[] = [
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert "HH:MM" 24‑h string to 12‑h format */
function to12h(time: string): string {
  // API sometimes appends a timezone offset like " (NZST)" – strip it
  const clean = time.replace(/\s*\(.*\)/, '');
  const [h, m] = clean.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return time;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

/** Convert "HH:MM" to minutes since midnight for comparison */
function toMinutes(time: string): number {
  const clean = time.replace(/\s*\(.*\)/, '');
  const [h, m] = clean.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return -1;
  return h * 60 + m;
}

/**
 * Calculate qibla bearing (degrees from true north) from a given location
 * to the Kaaba in Mecca (21.4225° N, 39.8262° E).
 * Uses the forward azimuth formula on a sphere.
 */
function calculateQibla(lat: number, lng: number): number {
  const meccaLat = 21.4225;
  const meccaLng = 39.8262;

  const latR = (lat * Math.PI) / 180;
  const meccaLatR = (meccaLat * Math.PI) / 180;
  const dLngR = ((meccaLng - lng) * Math.PI) / 180;

  const x =
    Math.sin(dLngR) *
    Math.cos(meccaLatR);
  const y =
    Math.cos(latR) * Math.sin(meccaLatR) -
    Math.sin(latR) * Math.cos(meccaLatR) * Math.cos(dLngR);

  const bearing = (Math.atan2(x, y) * 180) / Math.PI;
  return (bearing + 360) % 360;
}

/**
 * Determine which obligatory prayer is currently active or next.
 * Returns the prayer key and whether the time has passed (i.e. current) or is upcoming.
 */
function getCurrentOrNextPrayer(
  timings: Record<string, string>
): { key: PrayerKey; isCurrent: boolean } | null {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // Check if we're currently within a prayer window
  for (let i = 0; i < OBLIGATORY_PRAYERS.length; i++) {
    const curKey = OBLIGATORY_PRAYERS[i];
    const curMin = toMinutes(timings[curKey]);
    if (curMin < 0) continue;

    const nextKey = OBLIGATORY_PRAYERS[(i + 1) % OBLIGATORY_PRAYERS.length];
    let nextMin = toMinutes(timings[nextKey]);
    if (nextMin < 0) continue;

    // Wrap for Isha → Fajr (next day)
    if (nextMin <= curMin) nextMin += 24 * 60;

    if (nowMin >= curMin && nowMin < nextMin) {
      return { key: curKey, isCurrent: true };
    }
  }

  // Otherwise find the next upcoming prayer
  for (const key of OBLIGATORY_PRAYERS) {
    const min = toMinutes(timings[key]);
    if (min < 0) continue;
    if (min > nowMin) {
      return { key, isCurrent: false };
    }
  }

  // After Isha, next is tomorrow's Fajr
  return { key: 'Fajr', isCurrent: false };
}

// ---------------------------------------------------------------------------
// Sub‑components
// ---------------------------------------------------------------------------

function QiblaCompass({ bearing }: { bearing: number }) {
  const cardinal = useMemo(() => {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(bearing / 45) % 8;
    return dirs[idx];
  }, [bearing]);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-14 h-14 rounded-full border-2 border-emerald-600/30 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center">
        {/* Cardinal labels */}
        <span className="absolute -top-0.5 text-[8px] font-bold text-emerald-700 dark:text-emerald-300">
          N
        </span>
        <span className="absolute -bottom-0.5 text-[8px] font-bold text-emerald-700/50 dark:text-emerald-300/50">
          S
        </span>
        <span className="absolute -left-0.5 text-[8px] font-bold text-emerald-700/50 dark:text-emerald-300/50">
          W
        </span>
        <span className="absolute -right-0.5 text-[8px] font-bold text-emerald-700/50 dark:text-emerald-300/50">
          E
        </span>

        {/* Arrow pointing to qibla */}
        <Navigation
          size={20}
          className="text-emerald-600 dark:text-emerald-400 transition-transform duration-500"
          style={{
            transform: `rotate(${bearing}deg)`,
          }}
        />
      </div>
      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">
        {Math.round(bearing)}° {cardinal}
      </span>
    </div>
  );
}

function PrayerSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-14" />
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function PrayerTimes({ latitude, longitude, locationName }: PrayerTimesProps) {
  const [timings, setTimings] = useState<Record<string, string> | null>(null);
  const [readableDate, setReadableDate] = useState('');
  const [hijriDate, setHijriDate] = useState('');
  const [methodName, setMethodName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const qiblaBearing = useMemo(() => calculateQibla(latitude, longitude), [latitude, longitude]);

  // ---- Fetch prayer times ----
  const fetchTimes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const url = `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${latitude}&longitude=${longitude}&method=2`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`API returned ${res.status}`);
      const json: AladhanResponse = await res.json();
      if (json.code !== 200) throw new Error('Unexpected API response');

      setTimings(json.data.timings);
      setReadableDate(json.data.date.readable);
      setHijriDate(
        `${json.data.date.hijri.date} ${json.data.date.hijri.month.en} ${json.data.date.hijri.year}`
      );
      setMethodName(json.data.meta.method.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch prayer times');
    } finally {
      setLoading(false);
    }
  }, [latitude, longitude]);

  useEffect(() => {
    fetchTimes();
  }, [fetchTimes]);

  // ---- Auto‑refresh at midnight ----
  useEffect(() => {
    const now = new Date();
    const msUntilMidnight =
      (24 * 60 * 60 - now.getHours() * 3600 - now.getMinutes() * 60 - now.getSeconds()) * 1000 +
      1000; // 1s buffer

    const timeout = setTimeout(() => {
      fetchTimes();
      // Then set a 24h interval
      const interval = setInterval(fetchTimes, 24 * 60 * 60 * 1000);
      return () => clearInterval(interval);
    }, msUntilMidnight);

    return () => clearTimeout(timeout);
  }, [fetchTimes]);

  // ---- Derived data ----
  const currentOrNext = timings ? getCurrentOrNextPrayer(timings) : null;

  const prayerRows: PrayerRow[] = useMemo(() => {
    if (!timings) return [];
    return PRAYER_ORDER.map((key) => ({
      key,
      label: PRAYER_LABELS[key],
      time: timings[key] ?? '—',
    }));
  }, [timings]);

  // ---- Render ----
  return (
    <Card className="w-full max-w-sm border-emerald-200 dark:border-emerald-800/50 bg-white dark:bg-gray-950 overflow-hidden">
      {/* Header band */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-700 dark:to-teal-700 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-emerald-100" />
            <CardTitle className="text-base font-semibold text-white">
              {locationName ? `Prayer Times for ${locationName}` : 'Prayer Times'}
            </CardTitle>
          </div>
          <QiblaCompass bearing={qiblaBearing} />
        </div>
        {readableDate && (
          <p className="text-emerald-100 text-xs mt-1">
            {readableDate} &middot; {hijriDate}
          </p>
        )}
      </div>

      <CardContent className="px-4 pt-4 pb-4">
        {loading && !timings && <PrayerSkeleton />}

        {error && (
          <div className="text-center py-6">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            <button
              onClick={fetchTimes}
              className="mt-2 text-xs text-emerald-700 dark:text-emerald-400 underline underline-offset-2 hover:text-emerald-900 dark:hover:text-emerald-300"
            >
              Retry
            </button>
          </div>
        )}

        {timings && (
          <div className="space-y-1">
            {prayerRows.map((row, idx) => {
              const isObligatory = OBLIGATORY_PRAYERS.includes(row.key);
              const isActive = currentOrNext?.key === row.key;

              return (
                <div key={row.key}>
                  <div
                    className={`flex items-center justify-between py-1.5 px-2.5 rounded-md transition-colors ${
                      isActive
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 ring-1 ring-emerald-400/50 dark:ring-emerald-500/40'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-medium ${
                          isActive
                            ? 'text-emerald-800 dark:text-emerald-200'
                            : isObligatory
                              ? 'text-gray-800 dark:text-gray-200'
                              : 'text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {row.label}
                      </span>
                      {isActive && (
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 border-emerald-500 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60"
                        >
                          {currentOrNext?.isCurrent ? 'Now' : 'Next'}
                        </Badge>
                      )}
                      {!isObligatory && !isActive && (
                        <span className="text-[10px] text-gray-400 dark:text-gray-500">
                          {row.key === 'Imsak' ? 'pre‑dawn' : ''}
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-sm tabular-nums ${
                        isActive
                          ? 'font-semibold text-emerald-800 dark:text-emerald-200'
                          : isObligatory
                            ? 'text-gray-700 dark:text-gray-300'
                            : 'text-gray-400 dark:text-gray-500'
                      }`}
                    >
                      {to12h(row.time)}
                    </span>
                  </div>

                  {/* Separator after Sunrise (before the afternoon prayers) */}
                  {row.key === 'Sunrise' && idx < prayerRows.length - 1 && (
                    <Separator className="my-1.5 bg-emerald-200/60 dark:bg-emerald-800/30" />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Footer info */}
        {methodName && (
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-3 text-center">
            Method: {methodName} &middot; Qibla: {Math.round(qiblaBearing)}°
          </p>
        )}
      </CardContent>
    </Card>
  );
}
