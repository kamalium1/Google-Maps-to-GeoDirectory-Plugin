"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  FileText,
  Loader2,
  Play,
  Square,
  Sparkles,
  XCircle,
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
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Place } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type ItemStatus = "pending" | "running" | "done" | "error";

interface ItemState {
  id: string;
  title: string;
  status: ItemStatus;
  message?: string;
}

/* ------------------------------------------------------------------ */
/*  Concurrency runner with cancellation                               */
/* ------------------------------------------------------------------ */

async function runWithConcurrency<T>(
  items: T[],
  worker: (item: T, index: number) => Promise<void>,
  concurrency: number,
  shouldCancel: () => boolean
): Promise<void> {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) });
  await Promise.all(
    runners.map(async () => {
      while (cursor < items.length) {
        if (shouldCancel()) return;
        const idx = cursor++;
        await worker(items[idx], idx);
      }
    })
  );
}

/* ------------------------------------------------------------------ */
/*  Dialog                                                             */
/* ------------------------------------------------------------------ */

interface AIDescribeDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AIDescribeDialog({ open, onClose }: AIDescribeDialogProps) {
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

  const [items, setItems] = React.useState<ItemState[]>([]);
  const [running, setRunning] = React.useState(false);
  const [doneCount, setDoneCount] = React.useState(0);
  const [errorCount, setErrorCount] = React.useState(0);
  const cancelRef = React.useRef(false);

  // Reset scope to a sensible default whenever the dialog opens.
  React.useEffect(() => {
    if (open) {
      setScope(selectedPlaces.length > 0 ? "selected" : "all");
    }
  }, [open]);

  const scopedPlaces: Place[] =
    scope === "selected"
      ? selectedPlaces.length > 0
        ? selectedPlaces
        : places
      : places;

  const total = scopedPlaces.length;
  const progressPct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  // Stop any in-flight generation when dialog closes.
  React.useEffect(() => {
    if (!open && running) {
      cancelRef.current = true;
      setRunning(false);
    }
  }, [open]);

  const setItem = (id: string, patch: Partial<ItemState>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...patch } : it))
    );
  };

  const handleGenerate = async () => {
    if (scopedPlaces.length === 0) {
      toast({
        variant: "destructive",
        title: "No places to describe",
        description: "Select places or load data first.",
      });
      return;
    }
    cancelRef.current = false;
    setRunning(true);
    setDoneCount(0);
    setErrorCount(0);
    setItems(
      scopedPlaces.map((p) => ({
        id: p.id,
        title: p.title,
        status: "pending" as ItemStatus,
      }))
    );

    let ok = 0;
    let fail = 0;

    await runWithConcurrency(
      scopedPlaces,
      async (place: Place) => {
        if (cancelRef.current) return;
        setItem(place.id, { status: "running" });
        try {
          const res = await fetch("/api/ai/describe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ place }),
          });
          if (!res.ok) {
            const t = await res.text().catch(() => "");
            throw new Error(
              `Status ${res.status}${t ? `: ${t.slice(0, 160)}` : ""}`
            );
          }
          const data = (await res.json()) as { description?: string };
          const description =
            typeof data.description === "string"
              ? data.description.trim()
              : "";
          if (!description) throw new Error("Empty description returned.");
          updatePlace(place.id, { aiDescription: description });
          ok += 1;
          setDoneCount(ok);
          setItem(place.id, { status: "done" });
        } catch (err) {
          fail += 1;
          setErrorCount(fail);
          setItem(place.id, {
            status: "error",
            message:
              err instanceof Error ? err.message : "Failed to generate.",
          });
        }
      },
      2,
      () => cancelRef.current
    );

    setRunning(false);
    if (cancelRef.current) {
      toast({
        title: "Canceled",
        description: `Generated ${ok} description${ok === 1 ? "" : "s"} before cancel.`,
      });
    } else if (fail === 0) {
      toast({
        title: "Descriptions generated",
        description: `Successfully wrote AI copy for ${ok} place${ok === 1 ? "" : "s"}.`,
      });
    } else {
      toast({
        variant: "destructive",
        title: "Completed with errors",
        description: `${ok} succeeded, ${fail} failed. See the list for details.`,
      });
    }
  };

  const handleCancel = () => {
    cancelRef.current = true;
    setRunning(false);
  };

  const handleClose = () => {
    if (running) {
      cancelRef.current = true;
      setRunning(false);
    }
    onClose();
  };

  const scopeOptions: { value: "selected" | "all"; label: string }[] = [
    { value: "selected", label: `Selected (${selectedPlaces.length})` },
    { value: "all", label: `All (${places.length})` },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
            >
              <FileText className="size-4.5" />
            </span>
            <div>
              <DialogTitle>AI Descriptions</DialogTitle>
              <DialogDescription>
                Generate rich marketing copy for each place. Existing
                descriptions will be overwritten.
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
                  disabled={disabled || running}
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
          {scope === "selected" && selectedPlaces.length === 0 && (
            <p className="text-xs text-amber-600">
              No places are currently selected. Falling back to all places when
              you start.
            </p>
          )}
        </div>

        {/* Progress */}
        {(running || doneCount > 0 || errorCount > 0) && (
          <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium">
                {running ? (
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                ) : (
                  <Sparkles className="size-3.5 text-primary" />
                )}
                {running
                  ? "Generating descriptions…"
                  : errorCount > 0
                    ? `Done with ${errorCount} error${errorCount === 1 ? "" : "s"}`
                    : "All done"}
              </span>
              <span className="tabular-nums text-muted-foreground">
                {doneCount}/{total}
                {errorCount > 0 ? ` · ${errorCount} failed` : ""}
              </span>
            </div>
            <Progress value={progressPct} aria-label="Generation progress" />
          </div>
        )}

        {/* Live list */}
        {items.length > 0 && (
          <div
            className="emerald-scroll max-h-60 space-y-1 overflow-y-auto rounded-lg border p-2"
            aria-live="polite"
            aria-label="Per-place progress"
          >
            <AnimatePresence initial={false}>
              {items.map((it) => (
                <motion.div
                  key={it.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-sm",
                    it.status === "done"
                      ? "border-primary/20 bg-primary/5"
                      : it.status === "error"
                        ? "border-destructive/30 bg-destructive/5"
                        : it.status === "running"
                          ? "border-amber-400/40 bg-amber-500/5"
                          : "border-border bg-background"
                  )}
                >
                  <span className="mt-0.5 shrink-0">
                    {it.status === "done" ? (
                      <CheckCircle2 className="size-4 text-primary" />
                    ) : it.status === "error" ? (
                      <XCircle className="size-4 text-destructive" />
                    ) : it.status === "running" ? (
                      <Loader2 className="size-4 animate-spin text-amber-500" />
                    ) : (
                      <span className="block size-4 rounded-full border border-border" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{it.title}</div>
                    {it.status === "running" && (
                      <div className="text-xs text-amber-600">generating…</div>
                    )}
                    {it.status === "done" && (
                      <div className="text-xs text-primary">done</div>
                    )}
                    {it.status === "error" && (
                      <div className="text-xs text-destructive">
                        {it.message ?? "failed"}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <div className="mr-auto text-xs text-muted-foreground">
            {total} place{total === 1 ? "" : "s"} in scope · concurrency 2
          </div>
          {running ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              className="h-10 gap-2"
            >
              <Square className="size-4" />
              Cancel
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={total === 0}
              className="h-10 gap-2 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground hover:opacity-95"
            >
              <Play className="size-4" />
              Generate {total > 0 ? `(${total})` : ""}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AIDescribeDialog;
