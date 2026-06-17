"use client";

import * as React from "react";
import { motion, type Variants } from "framer-motion";
import {
  Code2,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Globe,
  Loader2,
  Map as MapIcon,
  Printer,
  Sparkles,
  Layers,
  CheckCircle2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  downloadText,
  placesToGeoDirectoryCSV,
} from "@/lib/csv-convert";
import {
  placesToGeoJSON,
  placesToJSON,
  placesToKML,
  placesToVCard,
  placesToWXR,
  printReport,
} from "@/lib/export-utils";
import type { Place } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Export format descriptor                                           */
/* ------------------------------------------------------------------ */

interface ExportFormat {
  id: string;
  title: string;
  description: string;
  extension: string;
  mime: string;
  filename: string;
  icon: typeof FileCode2;
  note: string;
  /** Build the export text. Returns "" for the print action. */
  build: (places: Place[]) => string;
  /** Special action (print) — when set, Download triggers this instead. */
  action?: (places: Place[]) => void;
  /** Optional extra detail block shown under the note (e.g. column list). */
  extraDetail?: React.ReactNode;
}

const GD_COLUMNS = [
  "post_title",
  "post_content",
  "post_address",
  "post_city",
  "post_region",
  "post_country",
  "post_zip",
  "post_latitude",
  "post_longitude",
  "post_phone",
  "post_website",
  "post_email",
  "post_category",
  "post_tags",
  "geodir_rating",
  "post_status",
  "post_type",
];

const FORMATS: ExportFormat[] = [
  {
    id: "gd-csv",
    title: "GeoDirectory CSV",
    description:
      "Pre-formatted CSV with the exact column schema expected by the WordPress GeoDirectory CSV importer.",
    extension: "csv",
    mime: "text/csv",
    filename: "geodirectory-places.csv",
    icon: FileCode2,
    note: "Pre-formatted for the WordPress GeoDirectory CSV importer.",
    build: placesToGeoDirectoryCSV,
    extraDetail: (
      <div className="mt-2">
        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Columns
        </div>
        <div className="flex flex-wrap gap-1">
          {GD_COLUMNS.map((c) => (
            <code
              key={c}
              className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
            >
              {c}
            </code>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "wxr",
    title: "WordPress WXR XML",
    description:
      "A WordPress eXtended RSS file that creates gd_place posts with all GeoDirectory meta fields on import.",
    extension: "xml",
    mime: "application/xml",
    filename: "geodirectory-import.xml",
    icon: Code2,
    note: "Import via WordPress Tools → Import → WordPress importer.",
    build: placesToWXR,
  },
  {
    id: "kml",
    title: "KML",
    description:
      "Keyhole Markup Language for opening your places in Google Earth or any GIS tool that supports KML.",
    extension: "kml",
    mime: "application/vnd.google-earth.kml+xml",
    filename: "places.kml",
    icon: Globe,
    note: "Google Earth / GIS.",
    build: placesToKML,
  },
  {
    id: "geojson",
    title: "GeoJSON",
    description:
      "A FeatureCollection of Point geometries with full place properties — ideal for web maps and data pipelines.",
    extension: "geojson",
    mime: "application/geo+json",
    filename: "places.geojson",
    icon: MapIcon,
    note: "Standard geospatial interchange format for web maps.",
    build: placesToGeoJSON,
  },
  {
    id: "json",
    title: "JSON",
    description:
      "A plain JSON dump of the full Place objects — useful for backups, scripting, or re-importing later.",
    extension: "json",
    mime: "application/json",
    filename: "places.json",
    icon: FileJson,
    note: "Raw structured backup of every field.",
    build: placesToJSON,
  },
  {
    id: "vcard",
    title: "vCard",
    description:
      "A vCard 3.0 address book file — import your places as contacts on macOS, iOS, Android, or Outlook.",
    extension: "vcf",
    mime: "text/vcard",
    filename: "places.vcf",
    icon: FileText,
    note: "Import into any contacts app (Apple Contacts, Google, Outlook).",
    build: placesToVCard,
  },
  {
    id: "print",
    title: "Print Report",
    description:
      "Opens a printable HTML report with summary statistics and a full place table — ready to save as PDF.",
    extension: "html",
    mime: "text/html",
    filename: "places-report.html",
    icon: Printer,
    note: "Printable HTML report with statistics.",
    build: () => "",
    action: (places) => printReport(places),
  },
];

/* ------------------------------------------------------------------ */
/*  Motion variants                                                    */
/* ------------------------------------------------------------------ */

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

/* ------------------------------------------------------------------ */
/*  Single export card                                                 */
/* ------------------------------------------------------------------ */

interface ExportCardProps {
  format: ExportFormat;
  places: Place[];
}

function ExportCard({ format, places }: ExportCardProps) {
  const { toast } = useToast();
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const Icon = format.icon;
  const isPrint = Boolean(format.action);

  const previewText = React.useMemo(() => {
    if (isPrint) return "";
    try {
      const text = format.build(places);
      return text.slice(0, 2000);
    } catch {
      return "";
    }
  }, [format, places, isPrint]);

  const handleDownload = async () => {
    if (places.length === 0) {
      toast({
        variant: "destructive",
        title: "Nothing to export",
        description: "Scrape or load demo data first.",
      });
      return;
    }
    setBusy(true);
    try {
      if (format.action) {
        format.action(places);
        toast({
          title: "Print window opened",
          description: format.title,
        });
      } else {
        const text = format.build(places);
        downloadText(format.filename, text, format.mime);
        toast({
          title: "Downloaded",
          description: format.filename,
        });
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Export failed",
        description:
          err instanceof Error ? err.message : "Could not generate the file.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (isPrint) return;
    if (places.length === 0) {
      toast({
        variant: "destructive",
        title: "Nothing to copy",
        description: "Scrape or load demo data first.",
      });
      return;
    }
    try {
      const text = format.build(places);
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied to clipboard",
        description: `${format.title} (${text.length.toLocaleString()} chars)`,
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description:
          err instanceof Error
            ? err.message
            : "Your browser blocked clipboard access.",
      });
    }
  };

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <CardHeader className="gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm"
            >
              <Icon className="size-4.5" />
            </span>
            <div>
              <CardTitle className="text-base leading-tight">
                {format.title}
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs">
                {format.description}
              </CardDescription>
            </div>
          </div>
          <Badge
            variant="secondary"
            className="shrink-0 font-mono text-[10px] uppercase"
          >
            .{format.extension}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-foreground/80">
          <Sparkles
            className="mr-1 inline size-3 text-primary align-text-bottom"
            aria-hidden="true"
          />
          {format.note}
        </div>

        {format.extraDetail}

        {/* Action row */}
        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            onClick={handleDownload}
            disabled={busy || places.length === 0}
            className="h-10 gap-1.5 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground hover:opacity-95"
            aria-label={`Download ${format.title}`}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isPrint ? (
              <Printer className="size-4" />
            ) : (
              <Download className="size-4" />
            )}
            {isPrint ? "Print" : "Download"}
          </Button>
          {!isPrint ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleCopy}
              disabled={places.length === 0}
              className="h-10 gap-1.5"
              aria-label={`Copy ${format.title} to clipboard`}
            >
              <Copy className="size-4" />
              Copy
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPreviewOpen((o) => !o)}
              disabled={places.length === 0}
              className="h-10 gap-1.5"
              aria-expanded={previewOpen}
              aria-controls={`preview-${format.id}`}
            >
              <Layers className="size-4" />
              {previewOpen ? "Hide" : "Preview"}
            </Button>
          )}
        </div>

        {/* Preview toggle (hidden for print) */}
        {!isPrint && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setPreviewOpen((o) => !o)}
            className="h-7 self-start text-xs text-muted-foreground hover:text-foreground"
            aria-expanded={previewOpen}
            aria-controls={`preview-${format.id}`}
          >
            <Layers className="size-3.5" />
            {previewOpen ? "Hide preview" : "Show preview"}
          </Button>
        )}

        {previewOpen && !isPrint && (
          <pre
            id={`preview-${format.id}`}
            className="emerald-scroll max-h-60 overflow-auto rounded-lg bg-muted p-3 text-xs leading-relaxed"
            aria-label={`${format.title} preview`}
          >
            {previewText || "(empty)"}
            {previewText.length >= 2000 ? "\n…(truncated)" : ""}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Empty state CTA                                                    */
/* ------------------------------------------------------------------ */

function EmptyExport() {
  const loadDemo = useStore((s) => s.loadDemo);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const { toast } = useToast();

  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"
        >
          <Download className="size-7" />
        </span>
        <div className="space-y-1">
          <h3 className="text-lg font-semibold">No places to export yet</h3>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Run a scrape from Google Maps (via Apify) or load the demo dataset
            to see all the available export formats here.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveTab("scrape")}
            className="h-11"
          >
            Go to Scrape tab
          </Button>
          <Button
            type="button"
            onClick={() => {
              loadDemo();
              toast({
                title: "Demo data loaded",
                description: "32 New Zealand mosques are ready to export.",
              });
            }}
            className="h-11 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground hover:opacity-95"
          >
            Load demo data
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Main panel                                                         */
/* ------------------------------------------------------------------ */

export function ExportPanel() {
  const places = useStore((s) => s.places);
  const { toast } = useToast();
  const [ctaBusy, setCtaBusy] = React.useState(false);

  const handleQuickCSV = async () => {
    if (places.length === 0) {
      toast({
        variant: "destructive",
        title: "Nothing to export",
        description: "Scrape or load demo data first.",
      });
      return;
    }
    setCtaBusy(true);
    try {
      const text = placesToGeoDirectoryCSV(places);
      downloadText("geodirectory-places.csv", text, "text/csv");
      toast({
        title: "Downloaded",
        description: "geodirectory-places.csv",
      });
    } finally {
      setCtaBusy(false);
    }
  };

  if (places.length === 0) {
    return <EmptyExport />;
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Summary bar */}
      <motion.div variants={itemVariants}>
        <Card className="overflow-hidden">
          <CardContent className="flex flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm"
              >
                <CheckCircle2 className="size-5" />
              </span>
              <div>
                <p className="text-sm text-muted-foreground">
                  Ready to export
                </p>
                <p className="text-2xl font-bold leading-tight">
                  {places.length}{" "}
                  <span className="text-base font-medium text-muted-foreground">
                    {places.length === 1 ? "place" : "places"}
                  </span>
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={handleQuickCSV}
              disabled={ctaBusy}
              className="h-11 gap-2 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm hover:opacity-95"
            >
              {ctaBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              Download GeoDirectory CSV
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Export cards grid */}
      <motion.div
        variants={containerVariants}
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {FORMATS.map((format) => (
          <motion.div key={format.id} variants={itemVariants} className="h-full">
            <ExportCard format={format} places={places} />
          </motion.div>
        ))}
      </motion.div>

      {/* Footnote */}
      <motion.p
        variants={itemVariants}
        className={cn(
          "text-center text-xs text-muted-foreground",
          "max-w-2xl mx-auto"
        )}
      >
        All exports are generated locally in your browser. Your Apify token and
        place data never leave your device except when you explicitly trigger an
        AI action.
      </motion.p>
    </motion.div>
  );
}

export default ExportPanel;
