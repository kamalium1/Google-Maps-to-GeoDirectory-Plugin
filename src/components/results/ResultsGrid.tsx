"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { MapPin, Navigation, Star } from "lucide-react";

import type { Place } from "@/lib/types";
import { useStore } from "@/lib/store";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const GRADIENTS = [
  "from-emerald-500 to-teal-600",
  "from-teal-500 to-cyan-600",
  "from-green-500 to-emerald-600",
  "from-emerald-600 to-green-700",
  "from-cyan-600 to-emerald-700",
];

function gradientFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

function StarRow({ value }: { value?: number }) {
  if (value == null) return null;
  const rounded = Math.round(value);
  return (
    <div className="flex items-center gap-0.5" aria-label={`Rating ${value.toFixed(1)} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`size-3.5 ${i < rounded ? "fill-amber-400 text-amber-400" : "fill-none text-muted-foreground/40"}`}
          aria-hidden
        />
      ))}
      <span className="ml-1 text-xs font-medium tabular-nums">{value.toFixed(1)}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                              */
/* ------------------------------------------------------------------ */

interface PlaceCardProps {
  place: Place;
  index: number;
  isSelected: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

function PlaceCard({ place, index, isSelected, onToggle, onOpen }: PlaceCardProps) {
  const initial = (place.title || "?").charAt(0).toUpperCase();
  const gradient = gradientFor(place.id);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.025, 0.3) }}
      whileHover={{ y: -4 }}
      className={`group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md ${
        isSelected ? "border-primary ring-2 ring-primary/30" : "border-border/70"
      }`}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      aria-label={`Open details for ${place.title}`}
    >
      {/* Top accent bar */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${gradient}`} aria-hidden />

      {/* Hero */}
      <div className="relative">
        {place.imageUrl ? (
          <img
            src={place.imageUrl}
            alt={place.title}
            className="h-28 w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div
            className={`flex h-28 w-full items-center justify-center bg-gradient-to-br ${gradient}`}
            aria-hidden
          >
            <span className="text-4xl font-bold text-white/95 drop-shadow-sm">{initial}</span>
          </div>
        )}

        {/* Selection checkbox */}
        <div
          className="absolute right-2 top-2"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
        >
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggle}
            aria-label={`Select ${place.title}`}
            className="bg-background/80 backdrop-blur"
          />
        </div>

        {/* Source badge */}
        <div className="absolute bottom-2 left-2">
          <Badge variant="secondary" className="bg-background/85 text-[10px] capitalize backdrop-blur">
            {place.source}
          </Badge>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-1 font-semibold leading-tight text-foreground">{place.title}</h3>

        {(place.city || place.region) && (
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3 shrink-0" aria-hidden />
            <span className="truncate">
              {[place.city, place.region].filter(Boolean).join(", ")}
            </span>
          </p>
        )}

        <StarRow value={place.rating} />

        {place.categories && place.categories.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {place.categories.slice(0, 3).map((c) => (
              <Badge key={c} variant="outline" className="bg-primary/5 text-[10px] text-primary">
                {c}
              </Badge>
            ))}
          </div>
        )}

        {place.latitude != null && place.longitude != null && (
          <p className="mt-auto flex items-center gap-1 pt-1 text-[11px] text-muted-foreground/80">
            <Navigation className="size-3" aria-hidden />
            <span className="tabular-nums">
              {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
            </span>
          </p>
        )}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                    */
/* ------------------------------------------------------------------ */

export interface ResultsGridProps {
  places: Place[];
  onSelectPlace?: (p: Place) => void;
}

export function ResultsGrid({ places, onSelectPlace }: ResultsGridProps) {
  const selectedIds = useStore((s) => s.selectedIds);
  const toggleSelected = useStore((s) => s.toggleSelected);

  if (places.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-card/40 py-16 text-center">
        <div className="rounded-full bg-primary/10 p-4">
          <MapPin className="size-7 text-primary" aria-hidden />
        </div>
        <div>
          <p className="font-medium">No places to show yet</p>
          <p className="text-sm text-muted-foreground">
            Load demo data or scrape to begin. Adjust filters if results are hidden.
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      layout
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {places.map((p, i) => (
        <PlaceCard
          key={p.id}
          place={p}
          index={i}
          isSelected={selectedIds.includes(p.id)}
          onToggle={() => toggleSelected(p.id)}
          onOpen={() => onSelectPlace?.(p)}
        />
      ))}
    </motion.div>
  );
}

export default ResultsGrid;
