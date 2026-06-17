"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Search,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

type SortKey = "title" | "city" | "rating" | "reviewsCount" | null;
type SortDir = "asc" | "desc";

/** Quality score 0..5 based on presence of key fields. */
function qualityScore(p: Place): number {
  let s = 0;
  if (p.latitude != null && p.longitude != null) s++;
  if (p.phone) s++;
  if (p.website) s++;
  if (p.address) s++;
  if (p.rating != null) s++;
  return s;
}

function qualityClass(score: number): {
  dot: string;
  label: string;
} {
  if (score >= 4) return { dot: "bg-emerald-500", label: "Good" };
  if (score === 3) return { dot: "bg-amber-500", label: "Partial" };
  return { dot: "bg-rose-500", label: "Poor" };
}

function StarRating({ value }: { value?: number }) {
  if (value == null) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
      <span className="font-medium tabular-nums">{value.toFixed(1)}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Inline-editable cell                                              */
/* ------------------------------------------------------------------ */

interface InlineCellProps {
  value: string | undefined;
  placeholder?: string;
  onCommit: (v: string) => void;
  className?: string;
  title?: string;
}

function InlineCell({ value, placeholder, onCommit, className, title }: InlineCellProps) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value ?? "");
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (editing) {
      setDraft(value ?? "");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [editing, value]);

  const commit = () => {
    setEditing(false);
    const next = draft.trim();
    if (next !== (value ?? "")) onCommit(next);
  };

  if (editing) {
    return (
      <Input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setEditing(false);
          }
        }}
        className="h-7 max-w-[16rem] text-sm"
        aria-label="Edit field"
      />
    );
  }

  return (
    <button
      type="button"
      title={title ?? "Double-click to edit"}
      onDoubleClick={() => setEditing(true)}
      className={`group/cell relative inline-flex max-w-[20rem] truncate rounded px-1 py-0.5 text-left hover:bg-accent/60 ${className ?? ""}`}
    >
      <span className="truncate">{value || <span className="text-muted-foreground/60">{placeholder ?? "—"}</span>}</span>
      <Pencil className="ml-1 size-3 shrink-0 opacity-0 transition-opacity group-hover/cell:opacity-60" aria-hidden />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                    */
/* ------------------------------------------------------------------ */

export interface ResultsTableProps {
  places: Place[];
  onSelectPlace?: (p: Place) => void;
}

export function ResultsTable({ places, onSelectPlace }: ResultsTableProps) {
  const { toast } = useToast();
  const selectedIds = useStore((s) => s.selectedIds);
  const toggleSelected = useStore((s) => s.toggleSelected);
  const setSelected = useStore((s) => s.setSelected);
  const clearSelected = useStore((s) => s.clearSelected);
  const updatePlace = useStore((s) => s.updatePlace);
  const removePlaces = useStore((s) => s.removePlaces);

  const [sortKey, setSortKey] = React.useState<SortKey>("title");
  const [sortDir, setSortDir] = React.useState<SortDir>("asc");
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [aiLoading, setAiLoading] = React.useState<Record<string, "describe" | "enrich" | "image" | undefined>>({});

  const sortedPlaces = React.useMemo(() => {
    if (!sortKey) return places;
    const arr = [...places];
    arr.sort((a, b) => {
      let av: string | number | undefined;
      let bv: string | number | undefined;
      if (sortKey === "title") {
        av = a.title.toLowerCase();
        bv = b.title.toLowerCase();
      } else if (sortKey === "city") {
        av = (a.city ?? "").toLowerCase();
        bv = (b.city ?? "").toLowerCase();
      } else if (sortKey === "rating") {
        av = a.rating ?? -1;
        bv = b.rating ?? -1;
      } else if (sortKey === "reviewsCount") {
        av = a.reviewsCount ?? -1;
        bv = b.reviewsCount ?? -1;
      }
      if (av === bv) return 0;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      const cmp = av < bv ? -1 : 1;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [places, sortKey, sortDir]);

  const toggleSort = (key: NonNullable<SortKey>) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const allVisibleSelected =
    sortedPlaces.length > 0 && sortedPlaces.every((p) => selectedIds.includes(p.id));

  const handleSelectAllVisible = () => {
    if (allVisibleSelected) {
      // Deselect only the visible ones
      setSelected(selectedIds.filter((id) => !sortedPlaces.some((p) => p.id === id)));
    } else {
      const set = new Set(selectedIds);
      sortedPlaces.forEach((p) => set.add(p.id));
      setSelected(Array.from(set));
    }
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    removePlaces([deleteId]);
    toast({ title: "Place deleted", description: "The place has been removed." });
    setDeleteId(null);
  };

  const runAi = async (
    p: Place,
    kind: "describe" | "enrich" | "image"
  ) => {
    setAiLoading((m) => ({ ...m, [p.id]: kind }));
    try {
      if (kind === "describe") {
        const res = await fetch("/api/ai/describe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ place: p }),
        });
        if (!res.ok) throw new Error("Request failed");
        const data = (await res.json()) as { description?: string };
        if (data.description) {
          updatePlace(p.id, { aiDescription: data.description });
          toast({ title: "Description generated", description: "AI description saved to this place." });
        }
      } else if (kind === "enrich") {
        const res = await fetch("/api/ai/enrich", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ place: p }),
        });
        if (!res.ok) throw new Error("Request failed");
        const data = (await res.json()) as { info?: string; sources?: { url: string; name: string; snippet?: string }[] };
        toast({
          title: "Web enrichment complete",
          description: data.info ? data.info.slice(0, 140) + (data.info.length > 140 ? "…" : "") : "Open the place for details.",
        });
      } else if (kind === "image") {
        const res = await fetch("/api/ai/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ place: p }),
        });
        if (!res.ok) throw new Error("Request failed");
        const data = (await res.json()) as { imageUrl?: string };
        if (data.imageUrl) {
          updatePlace(p.id, { imageUrl: data.imageUrl });
          toast({ title: "Image generated", description: "AI image saved to this place." });
        }
      }
    } catch {
      toast({ title: "AI request failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setAiLoading((m) => {
        const next = { ...m };
        delete next[p.id];
        return next;
      });
    }
  };

  if (places.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-card/40 py-16 text-center">
        <div className="rounded-full bg-primary/10 p-4">
          <Search className="size-7 text-primary" aria-hidden />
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

  const SortHeader = ({
    label,
    field,
    className,
  }: {
    label: string;
    field: NonNullable<SortKey>;
    className?: string;
  }) => (
    <button
      type="button"
      onClick={() => toggleSort(field)}
      className={`inline-flex items-center gap-1 hover:text-foreground ${className ?? ""}`}
    >
      {label}
      {sortKey === field ? (
        sortDir === "asc" ? (
          <ArrowUp className="size-3" aria-hidden />
        ) : (
          <ArrowDown className="size-3" aria-hidden />
        )
      ) : (
        <ChevronDown className="size-3 opacity-40" aria-hidden />
      )}
    </button>
  );

  return (
    <>
      <div className="max-h-[60vh] overflow-auto emerald-scroll rounded-xl border border-border/70 bg-card">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-3">
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={handleSelectAllVisible}
                  aria-label="Select all visible places"
                />
              </TableHead>
              <TableHead className="min-w-[14rem]"><SortHeader label="Name" field="title" /></TableHead>
              <TableHead className="min-w-[10rem]"><SortHeader label="City / Region" field="city" /></TableHead>
              <TableHead className="w-28"><SortHeader label="Rating" field="rating" /></TableHead>
              <TableHead className="w-24"><SortHeader label="Reviews" field="reviewsCount" /></TableHead>
              <TableHead className="w-40">Phone</TableHead>
              <TableHead className="w-10">Website</TableHead>
              <TableHead className="min-w-[12rem]">Categories</TableHead>
              <TableHead className="w-16 text-center">Quality</TableHead>
              <TableHead className="w-10 pr-3 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedPlaces.map((p) => {
              const isSelected = selectedIds.includes(p.id);
              const qs = qualityScore(p);
              const q = qualityClass(qs);
              const loading = aiLoading[p.id];
              return (
                <TableRow
                  key={p.id}
                  data-state={isSelected ? "selected" : undefined}
                  className={isSelected ? "bg-primary/5" : undefined}
                >
                  <TableCell className="pl-3">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSelected(p.id)}
                      aria-label={`Select ${p.title}`}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => onSelectPlace?.(p)}
                        className="text-left font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {p.title}
                      </button>
                      {p.address && (
                        <InlineCell
                          value={p.address}
                          placeholder="Add address"
                          onCommit={(v) => updatePlace(p.id, { address: v })}
                          className="block text-xs text-muted-foreground"
                          title="Double-click to edit address"
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <InlineCell
                      value={p.city}
                      placeholder="City"
                      onCommit={(v) => updatePlace(p.id, { city: v })}
                      className="block text-sm"
                    />
                    {p.region && (
                      <span className="block text-xs text-muted-foreground">
                        <MapPin className="mr-0.5 inline size-3" aria-hidden />
                        {p.region}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StarRating value={p.rating} />
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">
                    {p.reviewsCount != null ? p.reviewsCount.toLocaleString() : "—"}
                  </TableCell>
                  <TableCell>
                    {p.phone ? (
                      <a
                        href={`tel:${p.phone.replace(/[^+\d]/g, "")}`}
                        className="inline-flex items-center gap-1 text-sm hover:text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Phone className="size-3.5 text-primary" aria-hidden />
                        <span className="truncate">{p.phone}</span>
                      </a>
                    ) : (
                      <InlineCell
                        value={p.phone}
                        placeholder="Add phone"
                        onCommit={(v) => updatePlace(p.id, { phone: v })}
                        className="text-sm"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {p.website ? (
                      <a
                        href={p.website}
                        target="_blank"
                        rel="nofollow noreferrer noopener"
                        className="inline-flex size-8 items-center justify-center rounded-md text-primary hover:bg-accent"
                        aria-label={`Visit website for ${p.title}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Globe className="size-4" aria-hidden />
                      </a>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(p.categories ?? []).slice(0, 2).map((c) => (
                        <Badge key={c} variant="secondary" className="bg-primary/10 text-primary">
                          {c}
                        </Badge>
                      ))}
                      {(p.categories ?? []).length > 2 && (
                        <Badge variant="outline">+{(p.categories ?? []).length - 2}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span
                      className={`inline-block size-2.5 rounded-full ${q.dot}`}
                      title={`${q.label} (${qs}/5)`}
                      aria-label={`Quality: ${q.label}`}
                    />
                  </TableCell>
                  <TableCell className="pr-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Actions for ${p.title}`}
                        >
                          <MoreVertical className="size-4" aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => onSelectPlace?.(p)}>
                          <Pencil className="size-4" aria-hidden /> Edit / View details
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          disabled={loading === "describe"}
                          onClick={() => runAi(p, "describe")}
                        >
                          {loading === "describe" ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden />
                          ) : (
                            <Sparkles className="size-4" aria-hidden />
                          )}
                          AI describe
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={loading === "enrich"}
                          onClick={() => runAi(p, "enrich")}
                        >
                          {loading === "enrich" ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden />
                          ) : (
                            <Zap className="size-4" aria-hidden />
                          )}
                          AI enrich
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={loading === "image"}
                          onClick={() => runAi(p, "image")}
                        >
                          {loading === "image" ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden />
                          ) : (
                            <ImageIcon className="size-4" aria-hidden />
                          )}
                          AI image
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setDeleteId(p.id)}
                        >
                          <Trash2 className="size-4" aria-hidden /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Hidden external-link affordance kept for screen readers (website column uses Globe) */}
      <span className="sr-only">
        <ExternalLink aria-hidden />
        <Tag aria-hidden />
      </span>

      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm"
          >
            <span>
              <strong className="font-semibold text-primary">{selectedIds.length}</strong> place
              {selectedIds.length === 1 ? "" : "s"} selected
            </span>
            <Button variant="ghost" size="sm" onClick={clearSelected}>
              Clear selection
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this place?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The place will be removed from your working dataset.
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
    </>
  );
}

export default ResultsTable;
