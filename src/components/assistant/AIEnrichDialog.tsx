"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExternalLink,
  Globe,
  Info,
  Loader2,
  Save,
  Search,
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
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Place } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface EnrichSource {
  url: string;
  name?: string;
  snippet?: string;
}

interface EnrichResult {
  info: string;
  sources: EnrichSource[];
}

/* ------------------------------------------------------------------ */
/*  Dialog                                                             */
/* ------------------------------------------------------------------ */

interface AIEnrichDialogProps {
  open: boolean;
  onClose: () => void;
  place: Place | null;
}

export function AIEnrichDialog({ open, onClose, place }: AIEnrichDialogProps) {
  const updatePlace = useStore((s) => s.updatePlace);
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string>("");
  const [result, setResult] = React.useState<EnrichResult | null>(null);
  const [saved, setSaved] = React.useState(false);

  // Reset state when the place changes or dialog closes.
  React.useEffect(() => {
    if (open) {
      setResult(null);
      setError("");
      setSaved(false);
      setLoading(false);
    }
  }, [open, place?.id]);

  const handleEnrich = async () => {
    if (!place) return;
    setLoading(true);
    setError("");
    setResult(null);
    setSaved(false);
    try {
      const res = await fetch("/api/ai/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place }),
      });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(
          `Status ${res.status}${t ? `: ${t.slice(0, 200)}` : ""}`
        );
      }
      const data = (await res.json()) as Partial<EnrichResult>;
      const info = typeof data.info === "string" ? data.info.trim() : "";
      const sources = Array.isArray(data.sources) ? data.sources : [];
      if (!info && sources.length === 0) {
        throw new Error("The web search returned no usable information.");
      }
      setResult({ info, sources });
      toast({
        title: "Enrichment complete",
        description: `Found ${sources.length} source${sources.length === 1 ? "" : "s"}.`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to enrich from the web.";
      setError(msg);
      toast({
        variant: "destructive",
        title: "Enrichment failed",
        description: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!place || !result?.info) return;
    const existing = place.description?.trim() ?? "";
    const merged = existing
      ? `${existing}\n\n${result.info}`
      : result.info;
    updatePlace(place.id, { description: merged });
    setSaved(true);
    toast({
      title: "Saved to description",
      description: "The AI info was appended to this place's description.",
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
            >
              <Globe className="size-4.5" />
            </span>
            <div className="min-w-0">
              <DialogTitle>Web Enrichment</DialogTitle>
              <DialogDescription>
                Searches the web for extra info about a place and summarizes it
                with AI.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {!place ? (
          <div className="rounded-lg border border-dashed border-primary/30 bg-primary/5 p-6 text-center">
            <Info
              className="mx-auto mb-2 size-6 text-primary"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">No place selected</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Open this action from a place's detail panel, or pick a place on
              the Results tab to enrich it.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Place context */}
            <div className="rounded-lg border bg-muted/30 p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Place
              </div>
              <div className="mt-0.5 truncate text-sm font-medium">
                {place.title}
              </div>
              {(place.city || place.country) && (
                <div className="text-xs text-muted-foreground">
                  {[place.city, place.country].filter(Boolean).join(", ")}
                </div>
              )}
            </div>

            {/* Action button */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={handleEnrich}
                disabled={loading}
                className="h-10 gap-2 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground hover:opacity-95"
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Search className="size-4" />
                )}
                {loading ? "Searching the web…" : "Enrich from web"}
              </Button>
              {result && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSave}
                  disabled={saved || !result.info}
                  className="h-10 gap-2"
                >
                  <Save className="size-4" />
                  {saved ? "Saved" : "Save info to description"}
                </Button>
              )}
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  <XCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Result info */}
            <AnimatePresence>
              {result?.info && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Sparkles className="size-3.5 text-primary" />
                    AI Summary
                  </div>
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm leading-relaxed">
                    {result.info.split(/\n{2,}/).map((para, i) => (
                      <p key={i} className="mb-2 last:mb-0">
                        {para.split(/\n/).map((line, j) => (
                          <React.Fragment key={j}>
                            {line}
                            {j < para.split(/\n/).length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </p>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Sources */}
            <AnimatePresence>
              {result && result.sources.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2"
                >
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Sources ({result.sources.length})
                  </div>
                  <div className="emerald-scroll max-h-64 space-y-2 overflow-y-auto pr-1">
                    {result.sources.map((src, i) => (
                      <motion.a
                        key={`${src.url}-${i}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className={cn(
                          "group flex items-start gap-2 rounded-lg border border-border bg-card p-3 transition-colors",
                          "hover:border-primary/40 hover:bg-accent/40"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
                        >
                          <ExternalLink className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium group-hover:text-primary">
                            {src.name || src.url}
                          </div>
                          {src.snippet && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                              {src.snippet}
                            </p>
                          )}
                          <div className="mt-0.5 truncate text-[10px] text-muted-foreground/80">
                            {src.url}
                          </div>
                        </div>
                      </motion.a>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {result && !result.info && result.sources.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No information could be extracted from the web for this place.
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AIEnrichDialog;
