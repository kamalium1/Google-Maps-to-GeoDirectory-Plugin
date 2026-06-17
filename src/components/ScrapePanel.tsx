"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Square,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { apifyToPlaces } from "@/lib/csv-convert";
import { cn } from "@/lib/utils";
import type { ApifyPlaceItem, JobStatus } from "@/lib/types";

const COUNTRIES = [
  "New Zealand",
  "Australia",
  "United Kingdom",
  "United States",
  "Canada",
  "Malaysia",
  "Indonesia",
  "Saudi Arabia",
  "Other",
] as const;

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ar", label: "العربية (Arabic)" },
  { code: "fr", label: "Français (French)" },
  { code: "de", label: "Deutsch (German)" },
  { code: "es", label: "Español (Spanish)" },
  { code: "ur", label: "اردو (Urdu)" },
  { code: "id", label: "Bahasa Indonesia" },
] as const;

const FLOW = ["Google Maps", "Apify", "Diriya", "CSV", "WordPress"];

const STEPS: {
  title: string;
  desc: string;
  icon: typeof Settings2;
}[] = [
  {
    title: "Configure",
    desc: "Set search terms, location, language and the max number of places.",
    icon: Settings2,
  },
  {
    title: "Scrape via Apify",
    desc: "The compass/crawler-google-places actor gathers Google Maps places.",
    icon: Workflow,
  },
  {
    title: "Review & enrich",
    desc: "Inspect results, then enrich with AI descriptions, categories & images.",
    icon: Sparkles,
  },
  {
    title: "Export to GeoDirectory",
    desc: "Download a CSV (or WXR/KML/GeoJSON) ready to import into WordPress.",
    icon: CheckCircle2,
  },
];

const STATUS_META: Record<
  JobStatus,
  { label: string; color: string; icon: React.ReactNode }
> = {
  idle: {
    label: "Idle",
    color: "text-muted-foreground bg-muted",
    icon: <Square className="size-3.5" />,
  },
  starting: {
    label: "Starting",
    color: "text-amber-600 bg-amber-500/10",
    icon: <Loader2 className="size-3.5 animate-spin" />,
  },
  running: {
    label: "Running",
    color: "text-primary bg-primary/10",
    icon: <Loader2 className="size-3.5 animate-spin" />,
  },
  ready: {
    label: "Ready",
    color: "text-amber-600 bg-amber-500/10",
    icon: <AlertCircle className="size-3.5" />,
  },
  succeeded: {
    label: "Succeeded",
    color: "text-emerald-600 bg-emerald-500/10",
    icon: <CheckCircle2 className="size-3.5" />,
  },
  failed: {
    label: "Failed",
    color: "text-destructive bg-destructive/10",
    icon: <AlertCircle className="size-3.5" />,
  },
  canceled: {
    label: "Canceled",
    color: "text-muted-foreground bg-muted",
    icon: <Square className="size-3.5" />,
  },
};

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ScrapePanel() {
  const config = useStore((s) => s.config);
  const setConfig = useStore((s) => s.setConfig);
  const setPlaces = useStore((s) => s.setPlaces);
  const setJob = useStore((s) => s.setJob);
  const setJobStatus = useStore((s) => s.setJobStatus);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const loadDemo = useStore((s) => s.loadDemo);
  const job = useStore((s) => s.job);
  const { toast } = useToast();

  const [showToken, setShowToken] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const cancelRef = React.useRef(false);

  // Clean up polling on unmount.
  React.useEffect(() => {
    return () => {
      cancelRef.current = true;
    };
  }, []);

  const isRunning =
    job.status === "starting" || job.status === "running" || busy;

  const pollJob = React.useCallback(
    async (jobId: string, token: string) => {
      cancelRef.current = false;
      // Poll until terminal, canceled, or unrecoverable network error.
      // Safety guard: 200 iterations × 3s ≈ 10 minutes.
      for (let i = 0; i < 200; i++) {
        if (cancelRef.current) return;
        try {
          const res = await fetch(
            `/api/scrape?jobId=${encodeURIComponent(
              jobId
            )}&token=${encodeURIComponent(token)}`,
            { method: "GET" }
          );
          if (!res.ok) {
            const text = await res.text().catch(() => "");
            throw new Error(
              `Status ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`
            );
          }
          const data = (await res.json()) as {
            status: JobStatus;
            progress?: number;
            message?: string;
            results?: ApifyPlaceItem[];
            resultsCount?: number;
          };

          if (cancelRef.current) return;

          setJob({
            id: jobId,
            status: data.status,
            progress: typeof data.progress === "number" ? data.progress : 0,
            message: data.message,
            resultsCount: data.resultsCount,
          });

          if (data.status === "succeeded") {
            const items = data.results ?? [];
            const places = apifyToPlaces(items);
            setPlaces(places);
            toast({
              title: "Scrape complete",
              description: `Imported ${places.length} place${
                places.length === 1 ? "" : "s"
              } from Apify.`,
            });
            setActiveTab("results");
            return;
          }

          if (data.status === "failed" || data.status === "canceled") {
            toast({
              variant: "destructive",
              title: "Scrape failed",
              description: data.message || "The Apify run did not complete.",
            });
            return;
          }

          await sleep(3000);
        } catch (err) {
          if (cancelRef.current) return;
          // Transient network blips: keep polling up to a couple retries.
          if (i >= 3) {
            setJobStatus("failed", {
              message:
                err instanceof Error ? err.message : "Network error while polling.",
            });
            toast({
              variant: "destructive",
              title: "Polling error",
              description:
                err instanceof Error ? err.message : "Network error while polling.",
            });
            return;
          }
          await sleep(3000);
        }
      }
      // Safety timeout.
      if (!cancelRef.current) {
        setJobStatus("failed", { message: "Timed out waiting for Apify run." });
        toast({
          variant: "destructive",
          title: "Timed out",
          description: "The Apify run did not finish within 10 minutes.",
        });
      }
    },
    [setJob, setPlaces, setActiveTab, setJobStatus, toast]
  );

  const handleStart = async () => {
    if (!config.apifyToken.trim()) {
      toast({
        variant: "destructive",
        title: "Apify token required",
        description: "Paste your Apify API token to start scraping.",
      });
      return;
    }
    if (!config.searchTerms.trim()) {
      toast({
        variant: "destructive",
        title: "Search terms required",
        description: "Add at least one search term (e.g. 'mosque').",
      });
      return;
    }
    setBusy(true);
    setJobStatus("starting", {
      id: "",
      progress: 0,
      message: "Submitting job to Apify…",
      startedAt: new Date().toISOString(),
      finishedAt: undefined,
    });
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
          `Status ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`
        );
      }
      const data = (await res.json()) as { jobId: string };
      if (!data.jobId) throw new Error("No jobId returned by /api/scrape.");

      setJob({
        id: data.jobId,
        status: "starting",
        progress: 0,
        message: "Job accepted by Apify. Waiting for results…",
        startedAt: new Date().toISOString(),
      });
      await pollJob(data.jobId, config.apifyToken);
    } catch (err) {
      setJobStatus("failed", {
        message: err instanceof Error ? err.message : "Failed to start scrape.",
      });
      toast({
        variant: "destructive",
        title: "Could not start scrape",
        description:
          err instanceof Error ? err.message : "Failed to start scrape.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = () => {
    cancelRef.current = true;
    setJobStatus("canceled", {
      message: "Polling canceled by user.",
      finishedAt: new Date().toISOString(),
    });
    toast({
      title: "Canceled",
      description: "Stopped polling for scrape results.",
    });
  };

  const handleDemo = () => {
    loadDemo();
    toast({
      title: "Demo data loaded",
      description: "32 New Zealand mosques are ready to explore.",
    });
    setActiveTab("results");
  };

  const statusMeta = STATUS_META[job.status] ?? STATUS_META.idle;
  const progressPct = Math.round((job.progress ?? 0) * 100);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]"
    >
      {/* LEFT — Scrape form */}
      <motion.div variants={itemVariants}>
        <Card className="overflow-hidden">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <RadarIconBadge />
                  Scrape from Google Maps
                </CardTitle>
                <CardDescription>
                  Powered by the{" "}
                  <a
                    href="https://apify.com/compass/crawler-google-places"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    compass/crawler-google-places
                  </a>{" "}
                  Apify actor.
                </CardDescription>
              </div>
              <Badge
                className={cn(
                  "gap-1 border-transparent px-2 py-1 text-xs font-medium",
                  statusMeta.color
                )}
                aria-live="polite"
              >
                {statusMeta.icon}
                {statusMeta.label}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Search terms */}
            <div className="space-y-1.5">
              <Label htmlFor="searchTerms">
                Search terms
                <span className="ml-1 text-destructive">*</span>
              </Label>
              <Textarea
                id="searchTerms"
                value={config.searchTerms}
                onChange={(e) => setConfig({ searchTerms: e.target.value })}
                placeholder={"mosque\nmasjid\nislamic centre"}
                rows={3}
                aria-describedby="searchTerms-help"
              />
              <p
                id="searchTerms-help"
                className="text-xs text-muted-foreground"
              >
                One per line, or comma-separated. Each term is searched
                independently in Google Maps.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Location */}
              <div className="space-y-1.5">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={config.location}
                  onChange={(e) => setConfig({ location: e.target.value })}
                  placeholder="Auckland, New Zealand"
                />
              </div>

              {/* Country */}
              <div className="space-y-1.5">
                <Label htmlFor="country">Country</Label>
                <Select
                  value={config.country}
                  onValueChange={(v) => setConfig({ country: v })}
                >
                  <SelectTrigger id="country" className="w-full">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Language */}
              <div className="space-y-1.5">
                <Label htmlFor="language">Language</Label>
                <Select
                  value={config.language}
                  onValueChange={(v) => setConfig({ language: v })}
                >
                  <SelectTrigger id="language" className="w-full">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l.code} value={l.code}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Max results */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="maxResults"
                  className="flex items-center justify-between"
                >
                  <span>Max results</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                    {config.maxResults}
                  </span>
                </Label>
                <Slider
                  id="maxResults"
                  min={10}
                  max={500}
                  step={5}
                  value={[config.maxResults]}
                  onValueChange={(v) =>
                    setConfig({ maxResults: v[0] ?? config.maxResults })
                  }
                  className="mt-3"
                  aria-label="Maximum number of results"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>10</span>
                  <span>500</span>
                </div>
              </div>
            </div>

            {/* Apify token */}
            <div className="space-y-1.5">
              <Label htmlFor="apifyToken">
                Apify API token
                <span className="ml-1 text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="apifyToken"
                  type={showToken ? "text" : "password"}
                  value={config.apifyToken}
                  onChange={(e) =>
                    setConfig({ apifyToken: e.target.value })
                  }
                  placeholder="apify_api_xxxxxxxxxxxxxxxxxx"
                  autoComplete="off"
                  spellCheck={false}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowToken((s) => !s)}
                  className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
                  aria-label={showToken ? "Hide token" : "Show token"}
                  title={showToken ? "Hide token" : "Show token"}
                >
                  {showToken ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Find it on your{" "}
                <a
                  href="https://console.apify.com/account/integrations"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-primary hover:underline"
                >
                  Apify account
                </a>{" "}
                → Integrations. Stored only in your browser.
              </p>
            </div>

            {/* Live progress */}
            {(isRunning ||
              job.status === "succeeded" ||
              job.status === "failed" ||
              job.status === "canceled") && (
              <div className="space-y-2 rounded-lg border border-border/60 bg-muted/40 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium">
                    {statusMeta.icon}
                    {job.message || statusMeta.label}
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    {progressPct}%
                    {typeof job.resultsCount === "number" &&
                          job.resultsCount > 0
                      ? ` · ${job.resultsCount} results`
                      : ""}
                  </span>
                </div>
                <Progress
                  value={progressPct}
                  className="h-2"
                  aria-label="Scrape progress"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                onClick={handleStart}
                disabled={isRunning}
                className="h-11 flex-1 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm hover:opacity-95"
              >
                {isRunning ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Play className="size-4" />
                )}
                {isRunning ? "Scraping…" : "Start Scraping"}
              </Button>
              {isRunning ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  className="h-11"
                >
                  <Square className="size-4" />
                  Cancel
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleDemo}
                  className="h-11"
                >
                  <RotateCcw className="size-4" />
                  Load Demo Data
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* RIGHT — How it works */}
      <motion.div variants={itemVariants}>
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="text-lg">How it works</CardTitle>
            <CardDescription>
              From a Google Maps search to a WordPress GeoDirectory import in
              four steps.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <ol className="space-y-3">
              {STEPS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <li
                    key={step.title}
                    className="flex items-start gap-3 rounded-lg border border-border/60 p-3 transition-colors hover:border-primary/40 hover:bg-accent/40"
                  >
                    <div className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-chart-2 text-sm font-bold text-primary-foreground">
                      {i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 font-medium">
                        <Icon className="size-4 text-primary" aria-hidden="true" />
                        {step.title}
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {step.desc}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Flow diagram */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Pipeline
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {FLOW.map((label, i) => (
                  <React.Fragment key={label}>
                    <Badge
                      variant={i === 2 ? "default" : "secondary"}
                      className={cn(
                        "px-2 py-1 text-xs",
                        i === 2 &&
                          "bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
                      )}
                    >
                      {label}
                    </Badge>
                    {i < FLOW.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="text-muted-foreground"
                      >
                        →
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3 text-xs text-muted-foreground">
              <Sparkles
                className="mb-1 size-4 text-primary"
                aria-hidden="true"
              />
              Tip: no Apify token? Click{" "}
              <span className="font-medium text-foreground">Load Demo Data</span>{" "}
              to explore the app with 32 real New Zealand mosques.
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}

/** Small emerald radar icon used in the form header. */
function RadarIconBadge() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-7 items-center justify-center rounded-md bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
    >
      <Play className="size-3.5" />
    </span>
  );
}

export default ScrapePanel;
