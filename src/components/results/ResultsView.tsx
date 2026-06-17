"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Database, Sparkles } from "lucide-react";

import type { Place } from "@/lib/types";
import { useStore } from "@/lib/store";

import { Button } from "@/components/ui/button";
import { BulkEditDialog } from "./BulkEditDialog";
import { CsvImportMerge } from "./CsvImportMerge";
import { PlaceDetailDialog } from "./PlaceDetailDialog";
import { ResultsGrid } from "./ResultsGrid";
import { ResultsTable } from "./ResultsTable";
import { ResultsToolbar } from "./ResultsToolbar";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const RATING_MAP: Record<string, number> = {
  "4.5": 4.5,
  "4.0": 4.0,
  "3.5": 3.5,
};

function matchesSearch(p: Place, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  const haystack = [
    p.title,
    p.city,
    p.address,
    p.region,
    p.country,
    p.postalCode,
    ...(p.categories ?? []),
    ...(p.tags ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

/* ------------------------------------------------------------------ */
/* Main component                                                    */
/* ------------------------------------------------------------------ */

export function ResultsView() {
  const places = useStore((s) => s.places);
  const selectedIds = useStore((s) => s.selectedIds);
  const viewMode = useStore((s) => s.viewMode);
  const loadDemo = useStore((s) => s.loadDemo);

  // Filter state (lifted)
  const [search, setSearch] = React.useState("");
  const [region, setRegion] = React.useState("all");
  const [category, setCategory] = React.useState("all");
  const [minRating, setMinRating] = React.useState("all");

  // Dialog state
  const [selectedPlaceId, setSelectedPlaceId] = React.useState<string | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = React.useState(false);
  const [csvImportOpen, setCsvImportOpen] = React.useState(false);

  // Derived option lists
  const regions = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of places) if (p.region) set.add(p.region);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [places]);

  const categories = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of places) for (const c of p.categories ?? []) set.add(c);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [places]);

  // Filtered dataset
  const filteredPlaces = React.useMemo(() => {
    const min = RATING_MAP[minRating];
    return places.filter((p) => {
      if (!matchesSearch(p, search)) return false;
      if (region !== "all" && p.region !== region) return false;
      if (category !== "all" && !(p.categories ?? []).includes(category)) return false;
      if (min != null && (p.rating == null || p.rating < min)) return false;
      return true;
    });
  }, [places, search, region, category, minRating]);

  const selectedPlaces = React.useMemo(
    () => places.filter((p) => selectedIds.includes(p.id)),
    [places, selectedIds]
  );

  const selectedPlace = React.useMemo(
    () => places.find((p) => p.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId]
  );

  const handleSelectPlace = (p: Place) => {
    setSelectedPlaceId(p.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4"
    >
      <ResultsToolbar
        search={search}
        onSearchChange={setSearch}
        region={region}
        onRegionChange={setRegion}
        category={category}
        onCategoryChange={setCategory}
        minRating={minRating}
        onMinRatingChange={setMinRating}
        regions={regions}
        categories={categories}
        filteredCount={filteredPlaces.length}
        totalCount={places.length}
        selectedPlaces={selectedPlaces}
        onOpenBulkEdit={() => setBulkEditOpen(true)}
        onOpenCsvImport={() => setCsvImportOpen(true)}
      />

      {places.length === 0 ? (
        <EmptyDataset onLoadDemo={loadDemo} />
      ) : viewMode === "table" ? (
        <ResultsTable places={filteredPlaces} onSelectPlace={handleSelectPlace} />
      ) : (
        <ResultsGrid places={filteredPlaces} onSelectPlace={handleSelectPlace} />
      )}

      {/* Dialogs */}
      <PlaceDetailDialog
        place={selectedPlace}
        open={selectedPlace !== null}
        onClose={() => setSelectedPlaceId(null)}
      />

      <BulkEditDialog
        open={bulkEditOpen}
        onClose={() => setBulkEditOpen(false)}
        selectedPlaces={selectedPlaces}
      />

      <CsvImportMerge open={csvImportOpen} onClose={() => setCsvImportOpen(false)} />
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Empty dataset state                                               */
/* ------------------------------------------------------------------ */

function EmptyDataset({ onLoadDemo }: { onLoadDemo: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border/70 bg-card/40 py-20 text-center">
      <div className="rounded-full bg-primary/10 p-5">
        <Database className="size-8 text-primary" aria-hidden />
      </div>
      <div className="space-y-1">
        <p className="text-lg font-semibold">Your dataset is empty</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Scrape Google Maps from the Scrape tab, import a CSV, or load the demo dataset (32 New
          Zealand mosques) to explore the Results tab.
        </p>
      </div>
      <Button onClick={onLoadDemo} className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
        <Sparkles className="size-4" aria-hidden /> Load demo data
      </Button>
    </div>
  );
}

export default ResultsView;
