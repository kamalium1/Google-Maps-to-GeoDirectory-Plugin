"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  GitCompare,
  Loader2,
  MapPin,
  MapPinned,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useStore } from "@/lib/store";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PlaceComparison } from "./PlaceComparison";

// Leaflet needs `window`; load PlaceMap client-side only.
const PlaceMap = dynamic(
  () => import("./PlaceMap").then((m) => m.PlaceMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[60vh] w-full items-center justify-center rounded-xl border md:h-[70vh]">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Loading map…
        </span>
      </div>
    ),
  }
);

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.04 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" as const },
  },
};

function StarBadge({ rating }: { rating?: number }) {
  if (typeof rating !== "number" || rating <= 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  return (
    <span className="inline-flex items-center gap-0.5">
      <Star
        className="size-3 fill-chart-5 text-chart-5"
        aria-hidden="true"
      />
      <span className="text-xs font-semibold tabular-nums">
        {rating.toFixed(1)}
      </span>
    </span>
  );
}

export function MapView() {
  const places = useStore((s) => s.places);
  const selectedIds = useStore((s) => s.selectedIds);

  // Local UI state (selections on the map tab — not the global selectedIds,
  // which is owned by the Results tab).
  const [regionFilter, setRegionFilter] = React.useState<string>("__all__");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | undefined>(
    undefined
  );
  const [compareOpen, setCompareOpen] = React.useState(false);

  // If the user selected exactly 2 places on the Results tab, offer them as
  // a starting point for the comparison dialog.
  const compareInitialIds = React.useMemo<[string, string] | undefined>(() => {
    if (selectedIds.length === 2)
      return [selectedIds[0]!, selectedIds[1]!];
    return undefined;
  }, [selectedIds]);

  const regions = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of places) {
      const r = (p.region || "Unknown").trim() || "Unknown";
      set.add(r);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [places]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return places.filter((p) => {
      if (regionFilter !== "__all__") {
        const r = (p.region || "Unknown").trim() || "Unknown";
        if (r !== regionFilter) return false;
      }
      if (q) {
        const hay = `${p.title} ${p.city ?? ""} ${p.address ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [places, regionFilter, query]);

  // Reset selection when it falls out of the filtered set.
  React.useEffect(() => {
    if (selectedId && !filtered.some((p) => p.id === selectedId)) {
      setSelectedId(undefined);
    }
  }, [filtered, selectedId]);

  const handleSelect = React.useCallback((p: Place) => {
    setSelectedId(p.id);
  }, []);

  if (places.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <span
            aria-hidden="true"
            className="inline-flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm"
          >
            <MapPinned className="size-8" />
          </span>
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold">Nothing to map yet</h3>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Scrape Google Maps or load the demo dataset to see places on an
              interactive Leaflet map with prayer times and Qibla direction.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-4"
    >
      {/* Top toolbar */}
      <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <MapPin className="size-3 text-primary" aria-hidden="true" />
            {filtered.length} of {places.length} places
          </Badge>
          {regions.length > 1 ? (
            <Badge variant="secondary" className="gap-1 text-xs">
              {regions.length} regions
            </Badge>
          ) : null}
          {selectedIds.length > 0 ? (
            <Badge variant="secondary" className="gap-1 text-xs">
              {selectedIds.length} selected
            </Badge>
          ) : null}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCompareOpen(true)}
          disabled={places.length < 2}
          className="gap-1.5"
        >
          <GitCompare className="size-4" aria-hidden="true" />
          Compare two places
          {compareInitialIds ? (
            <Badge
              variant="default"
              className="ml-1 bg-gradient-to-br from-primary to-chart-2 px-1.5 py-0 text-[10px] text-primary-foreground"
            >
              2 ready
            </Badge>
          ) : null}
        </Button>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Sidebar */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                Places
              </CardTitle>
              <CardDescription>
                Filter, search and pick a place to focus the map.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Search */}
              <Input
                placeholder="Search by name, city, address…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search places"
              />

              {/* Region filter */}
              {regions.length > 0 ? (
                <Select
                  value={regionFilter}
                  onValueChange={(v) => setRegionFilter(v)}
                >
                  <SelectTrigger id="region-filter" className="w-full">
                    <SelectValue placeholder="All regions" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">
                      All regions ({places.length})
                    </SelectItem>
                    {regions.map((r) => {
                      const count = places.filter(
                        (p) => ((p.region || "Unknown").trim() || "Unknown") === r
                      ).length;
                      return (
                        <SelectItem key={r} value={r}>
                          {r} ({count})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              ) : null}

              {/* List */}
              <ScrollArea className="emerald-scroll h-[52vh] rounded-md border border-border/60 pr-2">
                {filtered.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    No places match the current filters.
                  </div>
                ) : (
                  <ul className="space-y-1.5 p-1">
                    {filtered.map((p) => {
                      const isActive = p.id === selectedId;
                      return (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => handleSelect(p)}
                            aria-pressed={isActive}
                            className={cn(
                              "group flex w-full items-start gap-2.5 rounded-lg border border-transparent p-2.5 text-left transition-colors",
                              isActive
                                ? "border-primary/40 bg-primary/10"
                                : "hover:border-border/60 hover:bg-accent/50"
                            )}
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                                isActive
                                  ? "bg-gradient-to-br from-chart-5 to-primary text-primary-foreground"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              <MapPin className="size-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium">
                                {p.title}
                              </span>
                              <span className="mt-0.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                <span className="truncate">
                                  {[p.city, p.region]
                                    .filter(Boolean)
                                    .join(", ") || "Unknown"}
                                </span>
                                <StarBadge rating={p.rating} />
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </ScrollArea>

              {selectedId ? (
                <div className="flex items-center justify-between rounded-md border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs">
                  <span className="truncate text-foreground">
                    {filtered.find((p) => p.id === selectedId)?.title ??
                      "Selected"}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedId(undefined)}
                    className="h-6 px-2 text-xs"
                    aria-label="Clear selection"
                  >
                    <X className="size-3" />
                    Clear
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </motion.div>

        {/* Map */}
        <motion.div variants={itemVariants}>
          <PlaceMap
            places={filtered}
            onSelectPlace={handleSelect}
            selectedId={selectedId}
          />
        </motion.div>
      </div>

      <PlaceComparison
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        places={places}
        initialIds={compareInitialIds}
      />
    </motion.div>
  );
}

export default MapView;
