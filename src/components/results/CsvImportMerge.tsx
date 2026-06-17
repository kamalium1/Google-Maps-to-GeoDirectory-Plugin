"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { AlertCircle, FileSpreadsheet, Loader2, Plus, Upload, X } from "lucide-react";

import type { Place } from "@/lib/types";
import { csvTextToPlaces } from "@/lib/csv-convert";
import { useStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface CsvImportMergeProps {
  open: boolean;
  onClose: () => void;
}

export function CsvImportMerge({ open, onClose }: CsvImportMergeProps) {
  const { toast } = useToast();
  const setPlaces = useStore((s) => s.setPlaces);
  const addPlaces = useStore((s) => s.addPlaces);

  const [parsed, setParsed] = React.useState<Place[]>([]);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const [applying, setApplying] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      setParsed([]);
      setFileName(null);
      setError(null);
      setDragOver(false);
      setApplying(false);
    }
  }, [open]);

  const readFile = (file: File) => {
    setFileName(file.name);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? "");
        const places = csvTextToPlaces(text);
        if (places.length === 0) {
          setError("No valid rows found. Make sure your CSV has a header row with columns like post_title, post_city, etc.");
          setParsed([]);
          return;
        }
        setParsed(places);
        toast({
          title: "CSV parsed",
          description: `Found ${places.length} place${places.length === 1 ? "" : "s"}.`,
        });
      } catch {
        setError("Failed to parse the CSV file. Please check the format.");
        setParsed([]);
      }
    };
    reader.onerror = () => {
      setError("Could not read the file.");
      setParsed([]);
    };
    reader.readAsText(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) readFile(f);
    // Reset input value so selecting the same file again still fires
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) {
      if (!f.name.toLowerCase().endsWith(".csv")) {
        setError("Please drop a .csv file.");
        return;
      }
      readFile(f);
    }
  };

  const previewRows = parsed.slice(0, 8);
  const previewColumns = ["Title", "City", "Region", "Phone", "Website", "Categories"];

  const applyReplace = () => {
    if (parsed.length === 0) return;
    setApplying(true);
    setPlaces(parsed);
    toast({
      title: "Replaced all places",
      description: `${parsed.length} place${parsed.length === 1 ? "" : "s"} imported from CSV.`,
    });
    setApplying(false);
    onClose();
  };

  const applyMerge = () => {
    if (parsed.length === 0) return;
    setApplying(true);
    addPlaces(parsed);
    toast({
      title: "Merged into dataset",
      description: `Appended ${parsed.length} place${parsed.length === 1 ? "" : "s"} from CSV.`,
    });
    setApplying(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="size-5 text-primary" aria-hidden />
            Import places from CSV
          </DialogTitle>
          <DialogDescription>
            Drop a CSV file or browse. Columns like <code>post_title</code>, <code>post_city</code>,{" "}
            <code>post_address</code>, <code>post_latitude</code>, <code>post_phone</code> are
            recognized (GeoDirectory-style headers preferred).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Dropzone */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              dragOver
                ? "border-primary bg-primary/10"
                : "border-border/70 hover:border-primary/50 hover:bg-accent/40"
            }`}
            aria-label="Upload CSV file"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={handleFileInput}
            />
            <div className="rounded-full bg-primary/10 p-3">
              <FileSpreadsheet className="size-6 text-primary" aria-hidden />
            </div>
            <div>
              <p className="font-medium">
                {fileName ? (
                  <span className="inline-flex items-center gap-1.5">
                    {fileName}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFileName(null);
                        setParsed([]);
                        setError(null);
                      }}
                      className="rounded-full p-0.5 hover:bg-accent"
                      aria-label="Clear selected file"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </span>
                ) : (
                  "Drop your CSV here, or click to browse"
                )}
              </p>
              <p className="text-xs text-muted-foreground">Supports .csv up to a few MB</p>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}

          {parsed.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between text-sm">
                <span>
                  Found{" "}
                  <strong className="text-primary">{parsed.length}</strong> place
                  {parsed.length === 1 ? "" : "s"}
                </span>
                <span className="text-xs text-muted-foreground">
                  Showing first {previewRows.length} rows
                </span>
              </div>
              <div className="max-h-72 overflow-auto emerald-scroll rounded-lg border">
                <Table>
                  <TableHeader className="sticky top-0 bg-card">
                    <TableRow>
                      {previewColumns.map((c) => (
                        <TableHead key={c}>{c}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewRows.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="max-w-[12rem] truncate font-medium">{p.title}</TableCell>
                        <TableCell className="truncate">{p.city ?? "—"}</TableCell>
                        <TableCell className="truncate">{p.region ?? "—"}</TableCell>
                        <TableCell className="truncate">{p.phone ?? "—"}</TableCell>
                        <TableCell className="max-w-[10rem] truncate">{p.website ?? "—"}</TableCell>
                        <TableCell className="max-w-[12rem] truncate">
                          {(p.categories ?? []).join(", ") || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </motion.div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={applying}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={applyMerge}
            disabled={applying || parsed.length === 0}
          >
            {applying ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Plus className="size-4" aria-hidden />
            )}
            Merge (append)
          </Button>
          <Button onClick={applyReplace} disabled={applying || parsed.length === 0}>
            {applying ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Upload className="size-4" aria-hidden />
            )}
            Replace all
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default CsvImportMerge;
