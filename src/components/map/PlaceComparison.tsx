"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Check,
  GitCompare,
  Globe,
  MapPin,
  Minus,
  Phone,
  Star,
  Tag,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PlaceComparisonProps {
  open: boolean;
  onClose: () => void;
  places: Place[];
  /** Optional initial pair (e.g. from the global selection on the Results tab). */
  initialIds?: [string, string];
}

type BetterSide = "a" | "b" | "tie" | null;

interface Row {
  label: string;
  icon: React.ReactNode;
  valueA: React.ReactNode;
  valueB: React.ReactNode;
  better: BetterSide;
  rawA?: number | undefined;
  rawB?: number | undefined;
}

function StarRow({ rating }: { rating?: number }) {
  if (typeof rating !== "number" || rating <= 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="size-3.5 fill-chart-5 text-chart-5" aria-hidden="true" />
      <span className="font-semibold tabular-nums">{rating.toFixed(1)}</span>
    </span>
  );
}

function PlaceHeader({ place }: { place?: Place }) {
  if (!place) {
    return (
      <div className="rounded-lg border border-dashed border-border/60 p-3 text-center text-xs text-muted-foreground">
        Pick a place
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <p className="truncate text-sm font-semibold">{place.title}</p>
      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
        <MapPin className="size-3" aria-hidden="true" />
        {[place.city, place.region, place.country]
          .filter(Boolean)
          .join(", ") || "Unknown"}
      </p>
    </div>
  );
}

function renderCoord(p?: Place): string {
  if (
    !p ||
    typeof p.latitude !== "number" ||
    typeof p.longitude !== "number"
  ) {
    return "—";
  }
  return `${p.latitude.toFixed(4)}, ${p.longitude.toFixed(4)}`;
}

function renderCategories(p?: Place): React.ReactNode {
  if (!p?.categories || p.categories.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <div className="flex max-w-xs flex-wrap gap-1">
      {p.categories.slice(0, 4).map((c) => (
        <Badge key={c} variant="secondary" className="text-[10px]">
          {c}
        </Badge>
      ))}
      {p.categories.length > 4 ? (
        <Badge variant="outline" className="text-[10px]">
          +{p.categories.length - 4}
        </Badge>
      ) : null}
    </div>
  );
}

function renderWebsite(p?: Place): React.ReactNode {
  if (!p?.website) return <span className="text-muted-foreground">—</span>;
  let label = p.website;
  try {
    label = new URL(p.website).hostname.replace(/^www\./, "");
  } catch {
    /* keep raw */
  }
  return (
    <a
      href={p.website}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-primary hover:underline"
    >
      {label}
    </a>
  );
}

export function PlaceComparison({
  open,
  onClose,
  places,
  initialIds,
}: PlaceComparisonProps) {
  const [idA, setIdA] = React.useState<string>("");
  const [idB, setIdB] = React.useState<string>("");

  // Reset / auto-pick on open when there are at least 2 places.
  React.useEffect(() => {
    if (!open) return;
    if (places.length < 2) return;
    if (
      initialIds &&
      initialIds.length === 2 &&
      places.some((p) => p.id === initialIds[0]) &&
      places.some((p) => p.id === initialIds[1]) &&
      initialIds[0] !== initialIds[1]
    ) {
      setIdA(initialIds[0]);
      setIdB(initialIds[1]);
      return;
    }
    setIdA((prev) => (places.some((p) => p.id === prev) ? prev : places[0]!.id));
    setIdB((prev) =>
      places.some((p) => p.id === prev) ? prev : places[1]!.id
    );
  }, [open, places, initialIds]);

  const placeA = places.find((p) => p.id === idA);
  const placeB = places.find((p) => p.id === idB);

  const rows: Row[] = React.useMemo(() => {
    if (!placeA || !placeB) return [];
    const ratingA = typeof placeA.rating === "number" ? placeA.rating : 0;
    const ratingB = typeof placeB.rating === "number" ? placeB.rating : 0;
    const revA = typeof placeA.reviewsCount === "number" ? placeA.reviewsCount : 0;
    const revB = typeof placeB.reviewsCount === "number" ? placeB.reviewsCount : 0;

    const ratingBetter: BetterSide =
      ratingA === ratingB ? "tie" : ratingA > ratingB ? "a" : "b";
    const revBetter: BetterSide =
      revA === revB ? "tie" : revA > revB ? "a" : "b";

    return [
      {
        label: "Title",
        icon: <Tag className="size-3.5" aria-hidden="true" />,
        valueA: <span className="font-medium">{placeA.title}</span>,
        valueB: <span className="font-medium">{placeB.title}</span>,
        better: null,
      },
      {
        label: "City",
        icon: <MapPin className="size-3.5" aria-hidden="true" />,
        valueA: placeA.city ?? <span className="text-muted-foreground">—</span>,
        valueB: placeB.city ?? <span className="text-muted-foreground">—</span>,
        better: null,
      },
      {
        label: "Region",
        icon: <MapPin className="size-3.5" aria-hidden="true" />,
        valueA: placeA.region ?? <span className="text-muted-foreground">—</span>,
        valueB: placeB.region ?? <span className="text-muted-foreground">—</span>,
        better: null,
      },
      {
        label: "Rating",
        icon: <Star className="size-3.5" aria-hidden="true" />,
        valueA: <StarRow rating={placeA.rating} />,
        valueB: <StarRow rating={placeB.rating} />,
        better: ratingBetter,
        rawA: ratingA,
        rawB: ratingB,
      },
      {
        label: "Reviews",
        icon: <Users className="size-3.5" aria-hidden="true" />,
        valueA:
          revA > 0 ? (
            <span className="tabular-nums">{revA.toLocaleString()}</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
        valueB:
          revB > 0 ? (
            <span className="tabular-nums">{revB.toLocaleString()}</span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
        better: revBetter,
        rawA: revA,
        rawB: revB,
      },
      {
        label: "Phone",
        icon: <Phone className="size-3.5" aria-hidden="true" />,
        valueA: placeA.phone ? (
          <a href={`tel:${placeA.phone}`} className="text-primary hover:underline">
            {placeA.phone}
          </a>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
        valueB: placeB.phone ? (
          <a href={`tel:${placeB.phone}`} className="text-primary hover:underline">
            {placeB.phone}
          </a>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
        better: null,
      },
      {
        label: "Website",
        icon: <Globe className="size-3.5" aria-hidden="true" />,
        valueA: renderWebsite(placeA),
        valueB: renderWebsite(placeB),
        better: null,
      },
      {
        label: "Categories",
        icon: <Tag className="size-3.5" aria-hidden="true" />,
        valueA: renderCategories(placeA),
        valueB: renderCategories(placeB),
        better: null,
      },
      {
        label: "Coordinates",
        icon: <MapPin className="size-3.5" aria-hidden="true" />,
        valueA: (
          <span className="tabular-nums text-xs">{renderCoord(placeA)}</span>
        ),
        valueB: (
          <span className="tabular-nums text-xs">{renderCoord(placeB)}</span>
        ),
        better: null,
      },
    ];
  }, [placeA, placeB]);

  const verdict = React.useMemo(() => {
    if (!placeA || !placeB) return null;
    const ratingA = typeof placeA.rating === "number" ? placeA.rating : 0;
    const ratingB = typeof placeB.rating === "number" ? placeB.rating : 0;
    const revA = typeof placeA.reviewsCount === "number" ? placeA.reviewsCount : 0;
    const revB = typeof placeB.reviewsCount === "number" ? placeB.reviewsCount : 0;

    if (ratingA === 0 && ratingB === 0 && revA === 0 && revB === 0) {
      return `Both "${placeA.title}" and "${placeB.title}" are missing key metrics — pick two places with ratings to see a verdict.`;
    }

    let winner: string | null = null;
    if (ratingA > ratingB && revA >= revB) winner = placeA.title;
    else if (ratingB > ratingA && revB >= revA) winner = placeB.title;
    else if (revA > revB && ratingA >= ratingB) winner = placeA.title;
    else if (revB > revA && ratingB >= ratingA) winner = placeB.title;

    if (winner) {
      return `"${winner}" leads with a higher combined rating & review count.`;
    }
    if (ratingA === ratingB && revA === revB) {
      return `Both places have identical ratings and review counts — a perfect tie on the headline metrics.`;
    }
    return `Mixed result: "${placeA.title}" has a ${
      ratingA > ratingB ? "higher" : "lower"
    } rating, but ${
      revA > revB ? "more" : "fewer"
    } reviews than "${placeB.title}".`;
  }, [placeA, placeB]);

  const fewerThanTwo = places.length < 2;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <GitCompare className="size-5 text-primary" aria-hidden="true" />
            Compare places
          </DialogTitle>
          <DialogDescription>
            Pick two places to see a side-by-side breakdown. Higher rating and
            review counts are highlighted in emerald.
          </DialogDescription>
        </DialogHeader>

        {fewerThanTwo ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <span
              aria-hidden="true"
              className="inline-flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground"
            >
              <GitCompare className="size-6" />
            </span>
            <p className="text-sm font-medium">Not enough places to compare</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              You need at least two places in your dataset to use the
              comparison tool.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Selectors */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="cmp-a"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Place A
                </label>
                <Select value={idA} onValueChange={setIdA}>
                  <SelectTrigger id="cmp-a" className="w-full">
                    <SelectValue placeholder="Select place A" />
                  </SelectTrigger>
                  <SelectContent>
                    {places.map((p) => (
                      <SelectItem
                        key={p.id}
                        value={p.id}
                        disabled={p.id === idB}
                      >
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <PlaceHeader place={placeA} />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="cmp-b"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Place B
                </label>
                <Select value={idB} onValueChange={setIdB}>
                  <SelectTrigger id="cmp-b" className="w-full">
                    <SelectValue placeholder="Select place B" />
                  </SelectTrigger>
                  <SelectContent>
                    {places.map((p) => (
                      <SelectItem
                        key={p.id}
                        value={p.id}
                        disabled={p.id === idA}
                      >
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <PlaceHeader place={placeB} />
              </div>
            </div>

            {/* Comparison table */}
            {placeA && placeB ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="w-[28%] text-xs uppercase tracking-wide">
                          Field
                        </TableHead>
                        <TableHead className="text-xs uppercase tracking-wide">
                          Place A
                        </TableHead>
                        <TableHead className="text-xs uppercase tracking-wide">
                          Place B
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map((r) => (
                        <TableRow key={r.label}>
                          <TableCell className="text-xs font-medium text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              {r.icon}
                              {r.label}
                            </span>
                          </TableCell>
                          <TableCell
                            className={cn(
                              "text-sm",
                              r.better === "a" &&
                                "bg-primary/10 font-semibold text-foreground"
                            )}
                          >
                            <span className="flex items-center gap-1.5">
                              {r.better === "a" ? (
                                <Check
                                  className="size-3.5 text-primary"
                                  aria-hidden="true"
                                />
                              ) : null}
                              {r.valueA}
                            </span>
                          </TableCell>
                          <TableCell
                            className={cn(
                              "text-sm",
                              r.better === "b" &&
                                "bg-primary/10 font-semibold text-foreground"
                            )}
                          >
                            <span className="flex items-center gap-1.5">
                              {r.better === "b" ? (
                                <Check
                                  className="size-3.5 text-primary"
                                  aria-hidden="true"
                                />
                              ) : null}
                              {r.valueB}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Verdict */}
                {verdict ? (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3 text-xs text-foreground">
                    <Minus
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{verdict}</span>
                  </div>
                ) : null}
              </motion.div>
            ) : (
              <div className="rounded-lg border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">
                Select two different places above to see the comparison.
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default PlaceComparison;
