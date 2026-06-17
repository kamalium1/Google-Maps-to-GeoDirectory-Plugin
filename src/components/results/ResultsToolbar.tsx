"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eraser,
  LayoutGrid,
  Pencil,
  Search,
  Table2,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import type { Place } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface ResultsToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  region: string;
  onRegionChange: (v: string) => void;
  category: string;
  onCategoryChange: (v: string) => void;
  minRating: string;
  onMinRatingChange: (v: string) => void;
  regions: string[];
  categories: string[];
  filteredCount: number;
  totalCount: number;
  selectedPlaces: Place[];
  onOpenBulkEdit: () => void;
  onOpenCsvImport: () => void;
}

const RATING_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All ratings" },
  { value: "4.5", label: "4.5+" },
  { value: "4.0", label: "4.0+" },
  { value: "3.5", label: "3.5+" },
];

export function ResultsToolbar({
  search,
  onSearchChange,
  region,
  onRegionChange,
  category,
  onCategoryChange,
  minRating,
  onMinRatingChange,
  regions,
  categories,
  filteredCount,
  totalCount,
  selectedPlaces,
  onOpenBulkEdit,
  onOpenCsvImport,
}: ResultsToolbarProps) {
  const { toast } = useToast();
  const viewMode = useStore((s) => s.viewMode);
  const setViewMode = useStore((s) => s.setViewMode);
  const removePlaces = useStore((s) => s.removePlaces);
  const clearPlaces = useStore((s) => s.clearPlaces);
  const clearSelected = useStore((s) => s.clearSelected);

  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [clearAllOpen, setClearAllOpen] = React.useState(false);

  const hasSelection = selectedPlaces.length > 0;
  const selectedIds = selectedPlaces.map((p) => p.id);

  const confirmDelete = () => {
    removePlaces(selectedIds);
    toast({
      title: "Places deleted",
      description: `${selectedIds.length} place${selectedIds.length === 1 ? "" : "s"} removed.`,
    });
    setDeleteOpen(false);
  };

  const confirmClearAll = () => {
    clearPlaces();
    toast({ title: "All places cleared", description: "Your working dataset is now empty." });
    setClearAllOpen(false);
  };

  return (
    <div className="sticky top-[3.6rem] z-20 -mx-1 space-y-2">
      {/* Main toolbar card */}
      <Card className="gap-0 rounded-xl p-3 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search */}
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, city, address, region…"
              className="h-9 pl-8"
              aria-label="Search places"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:bg-accent"
                aria-label="Clear search"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <Select value={region} onValueChange={onRegionChange}>
              <SelectTrigger className="h-9 w-[8.5rem]" aria-label="Filter by region">
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All regions</SelectItem>
                {regions.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={category} onValueChange={onCategoryChange}>
              <SelectTrigger className="h-9 w-[9rem]" aria-label="Filter by category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={minRating} onValueChange={onMinRatingChange}>
              <SelectTrigger className="h-9 w-[8rem]" aria-label="Filter by minimum rating">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RATING_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <ToggleGroup
              type="single"
              value={viewMode}
              onValueChange={(v) => {
                if (v === "table" || v === "grid") setViewMode(v);
              }}
              variant="outline"
              aria-label="Switch view mode"
            >
              <ToggleGroupItem value="table" aria-label="Table view">
                <Table2 className="size-4" aria-hidden />
              </ToggleGroupItem>
              <ToggleGroupItem value="grid" aria-label="Grid view">
                <LayoutGrid className="size-4" aria-hidden />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>

        {/* Count + actions row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <strong className="font-semibold text-foreground">{filteredCount}</strong> of{" "}
            <strong className="font-semibold text-foreground">{totalCount}</strong> place
            {totalCount === 1 ? "" : "s"}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={onOpenCsvImport}>
              <Upload className="size-4" aria-hidden /> Import CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setClearAllOpen(true)}
              disabled={totalCount === 0}
            >
              <Eraser className="size-4" aria-hidden /> Clear all
            </Button>
          </div>
        </div>
      </Card>

      {/* Selection bar (contextual) */}
      <AnimatePresence>
        {hasSelection && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -8 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2">
              <p className="text-sm">
                <strong className="font-semibold text-primary">{selectedPlaces.length}</strong>{" "}
                place{selectedPlaces.length === 1 ? "" : "s"} selected
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="default" onClick={onOpenBulkEdit}>
                  <Pencil className="size-4" aria-hidden /> Bulk edit
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="size-4" aria-hidden /> Delete
                </Button>
                <Button size="sm" variant="ghost" onClick={clearSelected}>
                  <X className="size-4" aria-hidden /> Clear selection
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete selected places?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to delete{" "}
              <strong className="text-foreground">{selectedPlaces.length}</strong> place
              {selectedPlaces.length === 1 ? "" : "s"}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear all confirmation */}
      <AlertDialog open={clearAllOpen} onOpenChange={setClearAllOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all places?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes every place from your working dataset. The action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmClearAll}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Clear all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default ResultsToolbar;
