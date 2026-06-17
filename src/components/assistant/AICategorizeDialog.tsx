"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  Tags,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Place } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type Phase = "idle" | "categorizing" | "applying" | "done" | "error";

interface PreviewRow {
  id: string;
  title: string;
  before: string | undefined;
  after: string | undefined;
}

/* ------------------------------------------------------------------ */
/*  Dialog                                                             */
/* ------------------------------------------------------------------ */

interface AICategorizeDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AICategorizeDialog({ open, onClose }: AICategorizeDialogProps) {
  const places = useStore((s) => s.places);
  const selectedIds = useStore((s) => s.selectedIds);
  const updatePlace = useStore((s) => s.updatePlace);
  const { toast } = useToast();

  const selectedPlaces = React.useMemo(
    () => places.filter((p) => selectedIds.includes(p.id)),
    [places, selectedIds]
  );

  const defaultScope: "selected" | "all" =
    selectedPlaces.length > 0 ? "selected" : "all";
  const [scope, setScope] = React.useState<"selected" | "all">(defaultScope);

  const [phase, setPhase] = React.useState<Phase>("idle");
  const [progress, setProgress] = React.useState(0);
  const [preview, setPreview] = React.useState<PreviewRow[]>([]);
  const [errorMsg, setErrorMsg] = React.useState<string>("");

  React.useEffect(() => {
    if (open) {
      setScope(selectedPlaces.length > 0 ? "selected" : "all");
      setPhase("idle");
      setPreview([]);
      setProgress(0);
      setErrorMsg("");
    }
  }, [open]);

  const scopedPlaces: Place[] =
    scope === "selected"
      ? selectedPlaces.length > 0
        ? selectedPlaces
        : places
      : places;

  const total = scopedPlaces.length;

  const handleCategorize = async () => {
    if (scopedPlaces.length === 0) {
      toast({
        variant: "destructive",
        title: "No places to categorize",
        description: "Select places or load data first.",
      });
      return;
    }
    setPhase("categorizing");
    setProgress(10);
    setErrorMsg("");
    setPreview(
      scopedPlaces.map((p) => ({
        id: p.id,
        title: p.title,
        before: p.aiCategory ?? p.categories?.[0],
        after: undefined,
      }))
    );

    try {
      const res = await fetch("/api/ai/categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ places: scopedPlaces }),
      });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(
          `Status ${res.status}${t ? `: ${t.slice(0, 200)}` : ""}`
        );
      }
      const data = (await res.json()) as { mapping?: Record<string, string> };
      const mapping = data.mapping ?? {};

      setPhase("applying");
      setProgress(50);

      // Apply each mapping, building a fresh preview list.
      let applied = 0;
      const updatedPreview: PreviewRow[] = [];
      for (const place of scopedPlaces) {
        const label = mapping[place.id] ?? mapping[place.title] ?? "";
        const after = label || undefined;
        updatedPreview.push({
          id: place.id,
          title: place.title,
          before: place.aiCategory ?? place.categories?.[0],
          after,
        });
        if (after) {
          const existingCats = place.categories ?? [];
          const merged = [after, ...existingCats.filter((c) => c !== after)];
          updatePlace(place.id, {
            aiCategory: after,
            categories: merged,
          });
          applied += 1;
        }
        setProgress(50 + Math.round((applied / total) * 50));
      }
      setPreview(updatedPreview);
      setPhase("done");
      setProgress(100);
      toast({
        title: "Categorization applied",
        description: `${applied} of ${total} place${
          total === 1 ? "" : "s"
        } got an AI category.`,
      });
    } catch (err) {
      setPhase("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to categorize places."
      );
      toast({
        variant: "destructive",
        title: "Categorization failed",
        description:
          err instanceof Error ? err.message : "Failed to categorize places.",
      });
    }
  };

  const handleReset = () => {
    setPhase("idle");
    setPreview([]);
    setProgress(0);
    setErrorMsg("");
  };

  const scopeOptions: { value: "selected" | "all"; label: string }[] = [
    { value: "selected", label: `Selected (${selectedPlaces.length})` },
    { value: "all", label: `All (${places.length})` },
  ];

  const isBusy = phase === "categorizing" || phase === "applying";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
            >
              <Tags className="size-4.5" />
            </span>
            <div>
              <DialogTitle>AI Auto-Categorize</DialogTitle>
              <DialogDescription>
                Sends your scoped places to the AI, which assigns a single best
                category to each. Categories are merged into each place's
                existing list without duplicates.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scope toggle */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Scope
          </div>
          <div
            role="radiogroup"
            aria-label="Scope"
            className="inline-flex w-full rounded-md border p-0.5"
          >
            {scopeOptions.map((opt) => {
              const active = scope === opt.value;
              const disabled =
                opt.value === "selected" && selectedPlaces.length === 0;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled || isBusy}
                  onClick={() => setScope(opt.value)}
                  className={cn(
                    "h-9 flex-1 rounded-[5px] px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    disabled && "cursor-not-allowed opacity-40 hover:bg-transparent"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Progress / status */}
        {phase !== "idle" && (
          <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium">
                {isBusy && (
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                )}
                {phase === "categorizing" && "Asking AI to categorize…"}
                {phase === "applying" && "Applying categories…"}
                {phase === "done" && (
                  <>
                    <CheckCircle2 className="size-3.5 text-primary" />
                    Done
                  </>
                )}
                {phase === "error" && (
                  <span className="text-destructive">Failed</span>
                )}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {progress}%
              </span>
            </div>
            <Progress value={progress} aria-label="Categorization progress" />
            {phase === "error" && errorMsg && (
              <p className="text-xs text-destructive">{errorMsg}</p>
            )}
          </div>
        )}

        {/* Before/after preview table */}
        {preview.length > 0 && (
          <div
            className="emerald-scroll max-h-72 overflow-y-auto rounded-lg border"
            aria-live="polite"
          >
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur">
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Place</th>
                  <th className="px-3 py-2 font-medium">Before</th>
                  <th className="px-2 py-2" aria-label="arrow" />
                  <th className="px-3 py-2 font-medium">After</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {preview.map((row) => (
                    <motion.tr
                      key={row.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-t"
                    >
                      <td className="max-w-[40%] truncate px-3 py-2 font-medium">
                        {row.title}
                      </td>
                      <td className="px-3 py-2">
                        {row.before ? (
                          <Badge variant="secondary" className="font-normal">
                            {row.before}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-2 py-2 text-muted-foreground">
                        <ArrowRight className="size-3.5" />
                      </td>
                      <td className="px-3 py-2">
                        {row.after ? (
                          <Badge className="bg-gradient-to-br from-primary to-chart-2 text-primary-foreground">
                            {row.after}
                          </Badge>
                        ) : isBusy ? (
                          <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            unchanged
                          </span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <div className="mr-auto text-xs text-muted-foreground">
            {total} place{total === 1 ? "" : "s"} in scope
          </div>
          {phase === "done" || phase === "error" ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-10"
            >
              Run again
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleCategorize}
              disabled={isBusy || total === 0}
              className="h-10 gap-2 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground hover:opacity-95"
            >
              {isBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Play className="size-4" />
              )}
              {isBusy ? "Working…" : `Categorize ${total > 0 ? `(${total})` : ""}`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AICategorizeDialog;
