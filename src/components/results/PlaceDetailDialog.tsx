"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Zap,
} from "lucide-react";

import type { Place } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

/* ------------------------------------------------------------------ */
/* Types & helpers                                                   */
/* ------------------------------------------------------------------ */

interface EnrichSource {
  url: string;
  name: string;
  snippet?: string;
}

interface PrayerTimings {
  Fajr?: string;
  Sunrise?: string;
  Dhuhr?: string;
  Asr?: string;
  Maghrib?: string;
  Isha?: string;
  [key: string]: string | undefined;
}

const PRAYER_KEYS: { key: string; label: string }[] = [
  { key: "Fajr", label: "Fajr" },
  { key: "Sunrise", label: "Sunrise" },
  { key: "Dhuhr", label: "Dhuhr" },
  { key: "Asr", label: "Asr" },
  { key: "Maghrib", label: "Maghrib" },
  { key: "Isha", label: "Isha" },
];

const ISLAMIC_KEYWORDS = ["mosque", "masjid", "islamic", "muslim"];

function isIslamicPlace(p: Place): boolean {
  const cats = (p.categories ?? []).map((c) => c.toLowerCase());
  const title = (p.title ?? "").toLowerCase();
  const tags = (p.tags ?? []).map((t) => t.toLowerCase());
  return [...cats, ...tags, title].some((s) => ISLAMIC_KEYWORDS.some((k) => s.includes(k)));
}

/* ------------------------------------------------------------------ */
/* Small sub-components                                              */
/* ------------------------------------------------------------------ */

function FieldRow({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  const [local, setLocal] = React.useState(value ?? "");
  React.useEffect(() => {
    setLocal(value ?? "");
  }, [value]);
  return (
    <div className="grid gap-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <Input
        type={type}
        value={local}
        placeholder={placeholder}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => {
          if (local !== (value ?? "")) onChange(local);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (local !== (value ?? "")) onChange(local);
          }
        }}
      />
    </div>
  );
}

function StarRow({ value, count }: { value?: number; count?: number }) {
  if (value == null) return <span className="text-xs text-muted-foreground">No ratings yet</span>;
  const rounded = Math.round(value);
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`size-4 ${i < rounded ? "fill-amber-400 text-amber-400" : "fill-none text-muted-foreground/40"}`}
            aria-hidden
          />
        ))}
      </div>
      <span className="font-semibold tabular-nums">{value.toFixed(1)}</span>
      {count != null && (
        <span className="text-xs text-muted-foreground">({count.toLocaleString()} reviews)</span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main dialog                                                       */
/* ------------------------------------------------------------------ */

export interface PlaceDetailDialogProps {
  place: Place | null;
  open: boolean;
  onClose: () => void;
  onUpdated?: (patch: Partial<Place>) => void;
}

export function PlaceDetailDialog({ place, open, onClose, onUpdated }: PlaceDetailDialogProps) {
  const { toast } = useToast();
  const updatePlace = useStore((s) => s.updatePlace);

  const [describeLoading, setDescribeLoading] = React.useState(false);
  const [enrichLoading, setEnrichLoading] = React.useState(false);
  const [imageLoading, setImageLoading] = React.useState(false);
  const [enrichInfo, setEnrichInfo] = React.useState<string | null>(null);
  const [enrichSources, setEnrichSources] = React.useState<EnrichSource[]>([]);
  const [prayerTimings, setPrayerTimings] = React.useState<PrayerTimings | null>(null);
  const [prayerLoading, setPrayerLoading] = React.useState(false);
  const [showPrayer, setShowPrayer] = React.useState(false);
  const [tagInput, setTagInput] = React.useState("");

  // Reset transient state when place changes
  React.useEffect(() => {
    setEnrichInfo(null);
    setEnrichSources([]);
    setPrayerTimings(null);
    setShowPrayer(isIslamicPlace(place ?? ({} as Place)));
    setTagInput("");
  }, [place?.id]);

  // Fetch prayer times when toggled on (or auto for Islamic places).
  // NOTE: prayerTimings/prayerLoading are deliberately NOT dependencies —
  // listing them would re-run this effect right after setPrayerLoading(true),
  // and the cleanup's `cancelled` flag would swallow both the result and the
  // loading reset, leaving the spinner stuck forever.
  React.useEffect(() => {
    if (!open || !place || !showPrayer) return;
    if (place.latitude == null || place.longitude == null) return;
    if (prayerTimings || prayerLoading) return;
    let cancelled = false;
    setPrayerLoading(true);
    fetch(
      `/api/prayer-times?lat=${place.latitude}&lng=${place.longitude}`
    )
      .then((r) => {
        if (!r.ok) throw new Error("prayer");
        return r.json();
      })
      .then((d: { timings?: PrayerTimings }) => {
        if (!cancelled && d.timings) setPrayerTimings(d.timings);
      })
      .catch(() => {
        if (!cancelled) {
          toast({
            title: "Could not load prayer times",
            description: "Please check the coordinates.",
            variant: "destructive",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setPrayerLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, place?.id, showPrayer]);

  if (!place) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const patch = (p: Partial<Place>) => {
    updatePlace(place.id, p);
    onUpdated?.(p);
  };

  /* ------------------- AI handlers ------------------- */

  const handleDescribe = async () => {
    setDescribeLoading(true);
    try {
      const res = await fetch("/api/ai/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place }),
      });
      if (!res.ok) throw new Error("describe");
      const data = (await res.json()) as { description?: string };
      if (data.description) {
        patch({ aiDescription: data.description });
        toast({ title: "Description generated", description: "Saved to this place." });
      }
    } catch {
      toast({ title: "AI describe failed", variant: "destructive" });
    } finally {
      setDescribeLoading(false);
    }
  };

  const handleEnrich = async () => {
    setEnrichLoading(true);
    try {
      const res = await fetch("/api/ai/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place }),
      });
      if (!res.ok) throw new Error("enrich");
      const data = (await res.json()) as { info?: string; sources?: EnrichSource[] };
      setEnrichInfo(data.info ?? null);
      setEnrichSources(data.sources ?? []);
      if (data.info || (data.sources ?? []).length) {
        toast({ title: "Web enrichment ready", description: "See details below." });
      } else {
        toast({ title: "No enrichment found", variant: "destructive" });
      }
    } catch {
      toast({ title: "AI enrich failed", variant: "destructive" });
    } finally {
      setEnrichLoading(false);
    }
  };

  const handleImage = async () => {
    setImageLoading(true);
    try {
      const res = await fetch("/api/ai/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place }),
      });
      if (!res.ok) throw new Error("image");
      const data = (await res.json()) as { imageUrl?: string };
      if (data.imageUrl) {
        patch({ imageUrl: data.imageUrl });
        toast({ title: "Image generated", description: "Saved to this place." });
      }
    } catch {
      toast({ title: "AI image failed", variant: "destructive" });
    } finally {
      setImageLoading(false);
    }
  };

  /* ------------------- Tags ------------------- */

  const addTag = () => {
    const t = tagInput.trim();
    if (!t) return;
    const existing = place.tags ?? [];
    if (existing.includes(t)) {
      setTagInput("");
      return;
    }
    patch({ tags: [...existing, t] });
    setTagInput("");
  };

  const removeTag = (t: string) => {
    const existing = place.tags ?? [];
    patch({ tags: existing.filter((x) => x !== t) });
  };

  const initial = (place.title || "?").charAt(0).toUpperCase();
  const mapsUrl =
    place.latitude != null && place.longitude != null
      ? `https://www.google.com/maps?q=${place.latitude},${place.longitude}`
      : null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="max-h-[92vh] max-w-4xl overflow-hidden p-0 sm:max-w-4xl"
        showCloseButton
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="flex max-h-[92vh] flex-col"
        >
          {/* Header */}
          <DialogHeader className="border-b px-6 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
              <div className="space-y-1">
                <DialogTitle className="text-xl leading-tight">{place.title}</DialogTitle>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  {(place.city || place.region) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" aria-hidden />
                      {[place.city, place.region].filter(Boolean).join(", ")}
                    </span>
                  )}
                  <Badge variant="secondary" className="capitalize">{place.source}</Badge>
                  {place.categories?.slice(0, 3).map((c) => (
                    <Badge key={c} variant="outline" className="bg-primary/5 text-primary">{c}</Badge>
                  ))}
                </div>
              </div>
              <StarRow value={place.rating} count={place.reviewsCount} />
            </div>
          </DialogHeader>

          <DialogDescription className="sr-only">
            View and edit details for {place.title}. Use the AI section to generate a description,
            enrich from the web, or generate an image.
          </DialogDescription>

          {/* Scrollable body */}
          <div className="emerald-scroll grid gap-6 overflow-y-auto px-6 py-5 md:grid-cols-2">
            {/* LEFT column */}
            <div className="space-y-4">
              {/* Hero */}
              <div className="overflow-hidden rounded-xl border">
                {place.imageUrl ? (
                  <img
                    src={place.imageUrl}
                    alt={place.title}
                    className="h-48 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-48 w-full items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-600">
                    <span className="text-6xl font-bold text-white/95 drop-shadow">{initial}</span>
                  </div>
                )}
              </div>

              {/* Coordinates */}
              {mapsUrl && (
                <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                      <Navigation className="size-3.5" aria-hidden />
                      <span className="tabular-nums">
                        {place.latitude?.toFixed(5)}, {place.longitude?.toFixed(5)}
                      </span>
                    </span>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="nofollow noreferrer noopener"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Google Maps <ExternalLink className="size-3" aria-hidden />
                    </a>
                  </div>
                </div>
              )}

              {/* Phone / website quick links */}
              <div className="flex flex-wrap gap-2">
                {place.phone && (
                  <Button asChild variant="outline" size="sm">
                    <a href={`tel:${place.phone.replace(/[^+\d]/g, "")}`}>
                      <Phone className="size-4" aria-hidden /> {place.phone}
                    </a>
                  </Button>
                )}
                {place.website && (
                  <Button asChild variant="outline" size="sm">
                    <a href={place.website} target="_blank" rel="nofollow noreferrer noopener">
                      <ExternalLink className="size-4" aria-hidden /> Website
                    </a>
                  </Button>
                )}
              </div>

              {/* AI section */}
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary">
                  <Sparkles className="size-4" aria-hidden /> AI tools
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={handleDescribe} disabled={describeLoading}>
                    {describeLoading ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Sparkles className="size-4" aria-hidden />
                    )}
                    Generate description
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleEnrich} disabled={enrichLoading}>
                    {enrichLoading ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <Zap className="size-4" aria-hidden />
                    )}
                    Enrich from web
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleImage} disabled={imageLoading}>
                    {imageLoading ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <ImageIcon className="size-4" aria-hidden />
                    )}
                    Generate image
                  </Button>
                </div>

                {place.aiDescription && (
                  <div className="mt-3 rounded-md border border-primary/20 bg-background/70 p-3 text-sm leading-relaxed">
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
                      AI description
                    </div>
                    {place.aiDescription}
                  </div>
                )}

                {enrichInfo && (
                  <div className="mt-3 rounded-md border bg-background/70 p-3 text-sm">
                    <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                      <Zap className="size-3.5" aria-hidden /> Web enrichment
                    </div>
                    <p className="leading-relaxed">{enrichInfo}</p>
                    {enrichSources.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs">
                        {enrichSources.map((s, i) => (
                          <li key={i}>
                            <a
                              href={s.url}
                              target="_blank"
                              rel="nofollow noreferrer noopener"
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              <ExternalLink className="size-3" aria-hidden />
                              {s.name || s.url}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {imageLoading && (
                  <div className="mt-3 flex h-32 items-center justify-center rounded-md border bg-background/40 text-sm text-muted-foreground">
                    <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> Generating image…
                  </div>
                )}
              </div>

              {/* Prayer times */}
              <div className="rounded-lg border p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <Clock className="size-4 text-primary" aria-hidden /> Prayer times
                  </span>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="prayer-toggle" className="text-xs text-muted-foreground">
                      Show
                    </Label>
                    <Switch
                      id="prayer-toggle"
                      checked={showPrayer}
                      onCheckedChange={setShowPrayer}
                    />
                  </div>
                </div>
                {showPrayer && (
                  <>
                    {place.latitude == null || place.longitude == null ? (
                      <p className="text-xs text-muted-foreground">
                        Coordinates are required to fetch prayer times.
                      </p>
                    ) : prayerLoading ? (
                      <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" aria-hidden /> Loading prayer times…
                      </div>
                    ) : prayerTimings ? (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {PRAYER_KEYS.map((pk) => {
                          const t = prayerTimings[pk.key];
                          return (
                            <div
                              key={pk.key}
                              className="rounded-md border bg-muted/30 px-2 py-1.5 text-center"
                            >
                              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                                {pk.label}
                              </div>
                              <div className="text-sm font-semibold tabular-nums">
                                {t ? t.replace(/:\d{2}$/, "") : "—"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">No prayer times available.</p>
                    )}
                  </>
                )}
              </div>

              {/* Opening hours */}
              {place.openingHours && Object.keys(place.openingHours).length > 0 && (
                <div className="rounded-lg border p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                    <Clock className="size-4 text-primary" aria-hidden /> Opening hours
                  </div>
                  <ul className="space-y-1 text-sm">
                    {Object.entries(place.openingHours).map(([day, times]) => (
                      <li key={day} className="flex justify-between gap-2">
                        <span className="text-muted-foreground">{day}</span>
                        <span className="text-right tabular-nums">
                          {Array.isArray(times) && times.length > 0 ? times.join(", ") : "Closed"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* RIGHT column — editable fields */}
            <div className="space-y-3">
              <FieldRow
                label="Name"
                value={place.title}
                onChange={(v) => patch({ title: v })}
                placeholder="Place name"
              />
              <FieldRow
                label="Address"
                value={place.address}
                onChange={(v) => patch({ address: v })}
                placeholder="Street address"
              />
              <div className="grid grid-cols-2 gap-3">
                <FieldRow
                  label="City"
                  value={place.city}
                  onChange={(v) => patch({ city: v })}
                />
                <FieldRow
                  label="Region"
                  value={place.region}
                  onChange={(v) => patch({ region: v })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FieldRow
                  label="Postal code"
                  value={place.postalCode}
                  onChange={(v) => patch({ postalCode: v })}
                />
                <FieldRow
                  label="Country"
                  value={place.country}
                  onChange={(v) => patch({ country: v })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FieldRow
                  label="Phone"
                  value={place.phone}
                  onChange={(v) => patch({ phone: v })}
                />
                <FieldRow
                  label="Email"
                  value={place.email}
                  onChange={(v) => patch({ email: v })}
                  type="email"
                />
              </div>
              <FieldRow
                label="Website"
                value={place.website}
                onChange={(v) => patch({ website: v })}
                placeholder="https://"
              />

              {/* Tags editor */}
              <div className="grid gap-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Tags</Label>
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder="Add a tag, press Enter"
                  />
                  <Button size="sm" variant="outline" onClick={addTag} type="button">
                    <Tag className="size-4" aria-hidden /> Add
                  </Button>
                </div>
                {place.tags && place.tags.length > 0 ? (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {place.tags.map((t) => (
                      <Badge key={t} variant="secondary" className="gap-1 bg-primary/10 text-primary">
                        {t}
                        <button
                          type="button"
                          onClick={() => removeTag(t)}
                          className="ml-0.5 inline-flex size-4 items-center justify-center rounded-full hover:bg-primary/20"
                          aria-label={`Remove tag ${t}`}
                        >
                          <Trash2 className="size-3" aria-hidden />
                        </button>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No tags yet.</p>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}

export default PlaceDetailDialog;
