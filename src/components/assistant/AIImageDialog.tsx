"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download,
  Image as ImageIcon,
  Info,
  Loader2,
  Save,
  Sparkles,
  Wand2,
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

interface ImageResult {
  imageUrl: string;
}

/* ------------------------------------------------------------------ */
/*  Dialog                                                             */
/* ------------------------------------------------------------------ */

interface AIImageDialogProps {
  open: boolean;
  onClose: () => void;
  place: Place | null;
}

export function AIImageDialog({ open, onClose, place }: AIImageDialogProps) {
  const updatePlace = useStore((s) => s.updatePlace);
  const { toast } = useToast();

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string>("");
  const [result, setResult] = React.useState<ImageResult | null>(null);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setResult(null);
      setError("");
      setSaved(false);
      setLoading(false);
    }
  }, [open, place?.id]);

  const handleGenerate = async () => {
    if (!place) return;
    setLoading(true);
    setError("");
    setResult(null);
    setSaved(false);
    try {
      const res = await fetch("/api/ai/image", {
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
      const data = (await res.json()) as Partial<ImageResult>;
      if (typeof data.imageUrl !== "string" || !data.imageUrl) {
        throw new Error("No image was returned by the AI.");
      }
      setResult({ imageUrl: data.imageUrl });
      toast({
        title: "Image generated",
        description: "Review the preview, then save it to the place.",
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to generate an image.";
      setError(msg);
      toast({
        variant: "destructive",
        title: "Image generation failed",
        description: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!place || !result?.imageUrl) return;
    updatePlace(place.id, { imageUrl: result.imageUrl });
    setSaved(true);
    toast({
      title: "Image saved",
      description: "The generated image is now the place's image.",
    });
  };

  const handleDownload = () => {
    if (!place || !result?.imageUrl) return;
    const a = document.createElement("a");
    a.href = result.imageUrl;
    const slug =
      place.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "place";
    a.download = `${slug}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
            >
              <Wand2 className="size-4.5" />
            </span>
            <div className="min-w-0">
              <DialogTitle>AI Image Generation</DialogTitle>
              <DialogDescription>
                Generates a representative exterior image for the place using a
                text-to-image model.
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
              the Results tab to generate an image for it.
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
              {place.categories && place.categories.length > 0 && (
                <div className="mt-1 text-xs text-muted-foreground">
                  {place.categories.slice(0, 3).join(" · ")}
                </div>
              )}
            </div>

            {/* Action button */}
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="h-10 w-full gap-2 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground hover:opacity-95"
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {loading ? "Generating image…" : "Generate image"}
            </Button>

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

            {/* Image preview */}
            <AnimatePresence>
              {result?.imageUrl && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-3"
                >
                  <div className="overflow-hidden rounded-lg border">
                    {/* The API returns a data:image/png;base64,... URL */}
                    <img
                      src={result.imageUrl}
                      alt={`AI-generated image of ${place.title}`}
                      className="aspect-square w-full object-cover"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDownload}
                      className="h-10 gap-2"
                    >
                      <Download className="size-4" />
                      Download PNG
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSave}
                      disabled={saved}
                      className="h-10 gap-2 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground hover:opacity-95"
                    >
                      <Save className="size-4" />
                      {saved ? "Saved" : "Save as place image"}
                    </Button>
                  </div>
                  {saved && (
                    <p className="flex items-center gap-1.5 text-xs text-primary">
                      <ImageIcon className="size-3.5" />
                      Saved — switch to the Results tab to see it on the card.
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Empty placeholder while idle */}
            {!result && !loading && !error && (
              <div
                className={cn(
                  "flex aspect-square w-full flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-center"
                )}
              >
                <ImageIcon
                  className="mb-2 size-8 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <p className="text-xs text-muted-foreground">
                  Your generated image will appear here.
                </p>
              </div>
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

export default AIImageDialog;
