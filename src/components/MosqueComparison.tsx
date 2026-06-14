'use client';

import { useState, useMemo } from 'react';
import {
  Star, MapPin, Globe, Phone, Mail, Clock, Navigation,
  ExternalLink, Check, X as XIcon, ArrowLeftRight,
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MosqueIcon } from '@/components/MosqueIcon';
import type { ApifyPlaceResult } from '@/lib/types';

// ─── Props ────────────────────────────────────────────────────────────────────

interface MosqueComparisonProps {
  places: ApifyPlaceResult[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Compact opening-hours string like "Mon: 9AM–5PM; Tue: …" */
function formatHoursCompact(hours: ApifyPlaceResult['openingHours']): string {
  if (!hours || hours.length === 0) return '';
  const sorted = [...hours].sort(
    (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day),
  );
  return sorted
    .map((h) => {
      const dayAbbr = h.day.slice(0, 3);
      const time = h.hours.length > 0 ? h.hours.join(', ') : 'Closed';
      return `${dayAbbr}: ${time}`;
    })
    .join('; ');
}

/** Render star icons for a numeric rating. */
function MiniStars({ score }: { score: number }) {
  const full = Math.floor(score);
  const hasHalf = score - full >= 0.3;
  const empty = 5 - full - (hasHalf ? 1 : 0);
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: full }).map((_, i) => (
        <Star key={`f${i}`} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
      ))}
      {hasHalf && (
        <span className="relative inline-block h-3.5 w-3.5">
          <Star className="absolute inset-0 h-3.5 w-3.5 text-amber-400/30" />
          <span className="absolute inset-0 overflow-x-clip" style={{ width: '50%' }}>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          </span>
        </span>
      )}
      {Array.from({ length: empty }).map((_, i) => (
        <Star key={`e${i}`} className="h-3.5 w-3.5 text-amber-400/30" />
      ))}
    </span>
  );
}

/** Status badge matching MosqueDetailDialog style. */
function ComparisonStatusBadge({ place }: { place: ApifyPlaceResult }) {
  if (place.permanentlyClosed) {
    return <Badge variant="destructive" className="text-[11px] gap-1">Closed</Badge>;
  }
  if (place.temporarilyClosed) {
    return (
      <Badge variant="outline" className="text-[11px] gap-1 border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-700">
        Temp. Closed
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[11px] gap-1 border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-700">
      Open
    </Badge>
  );
}

/** Check / Cross icon for presence indicators. */
function PresenceIcon({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) {
    return <XIcon className="h-3.5 w-3.5 text-rose-400 shrink-0" />;
  }
  return <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />;
}

/** Whether two primitive-ish values are "different". */
function isDifferent(a: unknown, b: unknown): boolean {
  if (a === b) return false;
  // Treat both null-ish as same
  const aEmpty = a === null || a === undefined || a === '' || (Array.isArray(a) && a.length === 0);
  const bEmpty = b === null || b === undefined || b === '' || (Array.isArray(b) && b.length === 0);
  if (aEmpty && bEmpty) return false;
  if (aEmpty !== bEmpty) return true;
  return String(a) !== String(b);
}

// ─── Comparison row definition ────────────────────────────────────────────────

interface ComparisonField {
  label: string;
  icon?: React.ReactNode;
  render: (place: ApifyPlaceResult) => React.ReactNode;
  raw: (place: ApifyPlaceResult) => unknown;
}

const COMPARISON_FIELDS: ComparisonField[] = [
  {
    label: 'Name',
    icon: <MosqueIcon className="h-3.5 w-3.5" />,
    render: (p) => (
      <span className="font-semibold text-sm leading-tight">{p.title}</span>
    ),
    raw: (p) => p.title,
  },
  {
    label: 'Status',
    icon: <Clock className="h-3.5 w-3.5" />,
    render: (p) => <ComparisonStatusBadge place={p} />,
    raw: (p) => (p.permanentlyClosed ? 'closed' : p.temporarilyClosed ? 'temp_closed' : 'open'),
  },
  {
    label: 'Rating',
    icon: <Star className="h-3.5 w-3.5" />,
    render: (p) =>
      p.totalScore !== null ? (
        <span className="inline-flex items-center gap-1.5">
          <MiniStars score={p.totalScore} />
          <span className="text-sm font-semibold">{p.totalScore.toFixed(1)}</span>
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">No rating</span>
      ),
    raw: (p) => p.totalScore,
  },
  {
    label: 'Reviews',
    render: (p) =>
      p.reviewsCount !== null ? (
        <span className="text-sm">{p.reviewsCount.toLocaleString()}</span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    raw: (p) => p.reviewsCount,
  },
  {
    label: 'Address',
    icon: <MapPin className="h-3.5 w-3.5" />,
    render: (p) =>
      p.address ? (
        <span className="text-sm leading-snug">{p.address}</span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    raw: (p) => p.address,
  },
  {
    label: 'City',
    render: (p) =>
      p.city ? <span className="text-sm">{p.city}</span> : <span className="text-xs text-muted-foreground">—</span>,
    raw: (p) => p.city,
  },
  {
    label: 'Region / State',
    render: (p) =>
      p.state ? <span className="text-sm">{p.state}</span> : <span className="text-xs text-muted-foreground">—</span>,
    raw: (p) => p.state,
  },
  {
    label: 'Postal Code',
    render: (p) =>
      p.postalCode ? (
        <span className="text-sm font-mono">{p.postalCode}</span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    raw: (p) => p.postalCode,
  },
  {
    label: 'Phone',
    icon: <Phone className="h-3.5 w-3.5" />,
    render: (p) =>
      p.phones && p.phones.length > 0 ? (
        <span className="text-sm">{p.phones[0]}</span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    raw: (p) => (p.phones.length > 0 ? p.phones[0] : null),
  },
  {
    label: 'Website',
    icon: <Globe className="h-3.5 w-3.5" />,
    render: (p) =>
      p.website ? (
        <a
          href={p.website}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-emerald-700 dark:text-emerald-400 hover:underline break-all inline-flex items-center gap-1"
        >
          {p.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    raw: (p) => p.website,
  },
  {
    label: 'Email',
    icon: <Mail className="h-3.5 w-3.5" />,
    render: (p) =>
      p.emails && p.emails.length > 0 ? (
        <a
          href={`mailto:${p.emails[0]}`}
          className="text-sm text-emerald-700 dark:text-emerald-400 hover:underline"
        >
          {p.emails[0]}
        </a>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    raw: (p) => (p.emails.length > 0 ? p.emails[0] : null),
  },
  {
    label: 'Categories',
    render: (p) =>
      p.categories && p.categories.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {p.categories.map((cat, i) => (
            <Badge
              key={i}
              variant="secondary"
              className="text-[10px] px-1.5 py-0 bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800"
            >
              {cat}
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    raw: (p) => (p.categories.length > 0 ? p.categories.join(',') : null),
  },
  {
    label: 'Opening Hours',
    icon: <Clock className="h-3.5 w-3.5" />,
    render: (p) => {
      const str = formatHoursCompact(p.openingHours);
      return str ? (
        <span className="text-xs leading-relaxed block max-h-24 overflow-y-auto">{str}</span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      );
    },
    raw: (p) => formatHoursCompact(p.openingHours) || null,
  },
  {
    label: 'Coordinates',
    icon: <Navigation className="h-3.5 w-3.5" />,
    render: (p) => (
      <span className="text-xs font-mono">
        {p.location.lat.toFixed(5)}, {p.location.lng.toFixed(5)}
      </span>
    ),
    raw: (p) => `${p.location.lat},${p.location.lng}`,
  },
  {
    label: 'Google Maps',
    icon: <ExternalLink className="h-3.5 w-3.5" />,
    render: (p) => {
      const url =
        p.url ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.title)}&query_place_id=${p.placeId}`;
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
        >
          View on Maps
          <ExternalLink className="h-3 w-3" />
        </a>
      );
    },
    raw: (p) => p.url,
  },
];

// ─── Main Component ───────────────────────────────────────────────────────────

export function MosqueComparison({ places, open, onOpenChange }: MosqueComparisonProps) {
  // Track selected indices – default to first two places
  const [leftIdx, setLeftIdx] = useState<number>(0);
  const [rightIdx, setRightIdx] = useState<number>(1);

  // Reset selections when places change significantly
  const placeCount = places.length;
  const safeLeft = Math.min(leftIdx, Math.max(0, placeCount - 1));
  const safeRight = Math.min(rightIdx, Math.max(0, placeCount - 1));

  const left = places[safeLeft] ?? null;
  const right = places[safeRight] ?? null;

  // Select options derived from places
  const selectOptions = useMemo(
    () =>
      places.map((p, i) => ({
        value: String(i),
        label: p.title,
      })),
    [places],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] p-0 gap-0 overflow-hidden">
        {/* ── Emerald gradient header ── */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-5">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                <ArrowLeftRight className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className="text-white text-lg leading-tight">
                  Compare Mosques
                </DialogTitle>
                <DialogDescription className="text-emerald-100 mt-1 text-sm">
                  Select two mosques to compare side by side
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* ── Selector row ── */}
        <div className="px-6 pt-5 pb-3 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* Left selector */}
          <div className="flex-1 w-full">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">
              Mosque A
            </label>
            <Select
              value={String(safeLeft)}
              onValueChange={(v) => {
                const idx = Number(v);
                setLeftIdx(idx);
              }}
            >
              <SelectTrigger className="w-full border-emerald-200 dark:border-emerald-800 focus:ring-emerald-500/30">
                <SelectValue placeholder="Select a mosque…" />
              </SelectTrigger>
              <SelectContent>
                {selectOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} disabled={opt.value === String(safeRight)}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* VS badge */}
          <div className="hidden sm:flex items-center justify-center self-end pb-0.5">
            <span className="relative flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 opacity-20 blur-md" />
              <Badge className="relative bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0 px-3 py-1 text-xs font-bold shadow-md">
                VS
              </Badge>
            </span>
          </div>

          {/* Right selector */}
          <div className="flex-1 w-full">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5 block">
              Mosque B
            </label>
            <Select
              value={String(safeRight)}
              onValueChange={(v) => {
                const idx = Number(v);
                setRightIdx(idx);
              }}
            >
              <SelectTrigger className="w-full border-emerald-200 dark:border-emerald-800 focus:ring-emerald-500/30">
                <SelectValue placeholder="Select a mosque…" />
              </SelectTrigger>
              <SelectContent>
                {selectOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} disabled={opt.value === String(safeLeft)}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        {/* ── Comparison body ── */}
        <ScrollArea className="max-h-[calc(90vh-220px)]">
          {placeCount < 2 ? (
            /* Empty / single-item state */
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-full mb-4">
                <ArrowLeftRight className="h-8 w-8 text-emerald-500" />
              </div>
              <p className="text-sm font-medium text-foreground">
                {placeCount === 0
                  ? 'No mosques available to compare'
                  : 'Add at least one more mosque to compare'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                You need at least two mosques to use the comparison feature.
              </p>
            </div>
          ) : (
            <div className="px-6 py-4">
              {/* Mobile VS badge */}
              <div className="flex sm:hidden items-center justify-center mb-4">
                <Badge className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-0 px-3 py-1 text-xs font-bold shadow-md">
                  VS
                </Badge>
              </div>

              {/* Comparison rows */}
              <div className="space-y-0">
                {COMPARISON_FIELDS.map((field, i) => {
                  const leftVal = left ? field.raw(left) : null;
                  const rightVal = right ? field.raw(right) : null;
                  const diff = left && right && isDifferent(leftVal, rightVal);

                  return (
                    <div
                      key={field.label}
                      className={[
                        'grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4 py-3 px-3 rounded-lg transition-colors',
                        i > 0 ? 'mt-0.5' : '',
                        diff
                          ? 'bg-amber-50/70 dark:bg-amber-950/20 ring-1 ring-amber-200/60 dark:ring-amber-800/40'
                          : 'hover:bg-muted/40',
                      ].join(' ')}
                    >
                      {/* Left cell */}
                      <div className="flex items-start gap-2 min-w-0">
                        <PresenceIcon value={leftVal} />
                        <div className="min-w-0 break-words">{left ? field.render(left) : <span className="text-xs text-muted-foreground">—</span>}</div>
                      </div>

                      {/* Center label (desktop) */}
                      <div className="hidden sm:flex flex-col items-center justify-center gap-1 min-w-[100px]">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                          {field.label}
                        </span>
                        {field.icon && (
                          <span className="text-muted-foreground/60">{field.icon}</span>
                        )}
                        {diff && (
                          <Badge className="text-[9px] px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/40 dark:text-amber-400 dark:border-amber-700">
                            Differs
                          </Badge>
                        )}
                      </div>

                      {/* Mobile label */}
                      <div className="sm:hidden flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground -mt-1 ml-5">
                        {field.icon}
                        {field.label}
                        {diff && (
                          <Badge className="text-[9px] px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/40 dark:text-amber-400 dark:border-amber-700">
                            Differs
                          </Badge>
                        )}
                      </div>

                      {/* Right cell */}
                      <div className="flex items-start gap-2 min-w-0">
                        <PresenceIcon value={rightVal} />
                        <div className="min-w-0 break-words">{right ? field.render(right) : <span className="text-xs text-muted-foreground">—</span>}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Summary row */}
              <Separator className="my-4" />
              <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground pb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Field present
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <XIcon className="h-3.5 w-3.5 text-rose-400" />
                  Field missing
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3.5 w-3.5 rounded-sm bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-700" />
                  Difference
                </span>
              </div>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
