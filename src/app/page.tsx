'use client';

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  MapPin, Download, Search, Globe, Phone, Star, Clock, Eye, EyeOff,
  Play, Loader2, CheckCircle2, XCircle, AlertTriangle, Building2,
  FileDown, FileJson, ArrowUpDown, ChevronUp, ChevronDown, ExternalLink,
  RefreshCw, Zap, Database, Map, Info, X, Check
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import type { ApifyPlaceResult, JobStatus, ScrapeConfig, ResultStats } from '@/lib/types';

// ============================================================
// Custom Mosque Icon (since Lucide doesn't have one)
// ============================================================
function MosqueIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2C10 2 8 4 8 6v1c-2 1-3 3-3 5h2v7H5v1h14v-1h-2v-7h2c0-2-1-4-3-5V6c0-2-2-4-4-4z" />
      <path d="M12 2v3" />
      <path d="M10 5h4" />
      <path d="M10 19v2" />
      <path d="M14 19v2" />
      <circle cx="12" cy="11" r="1.5" />
      <path d="M9 13h6" />
    </svg>
  );
}

// ============================================================
// Sort direction type
// ============================================================
type SortDir = 'asc' | 'desc' | null;

export default function HomePage() {
  const { toast } = useToast();
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  // ---- Configuration State ----
  const [config, setConfig] = useState<ScrapeConfig>({
    apiToken: '',
    searchTerms: 'mosque, masjid, islamic centre, islamic center',
    location: 'New Zealand',
    maxResults: 999,
    countryCode: 'nz',
    language: 'en',
    scrapeDetail: false,
  });
  const [showApiToken, setShowApiToken] = useState(false);

  // ---- Job State ----
  const [jobStatus, setJobStatus] = useState<JobStatus>('idle');
  const [runId, setRunId] = useState<string>('');
  const [datasetId, setDatasetId] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState('');
  const [progressValue, setProgressValue] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // ---- Results State ----
  const [results, setResults] = useState<ApifyPlaceResult[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [searchFilter, setSearchFilter] = useState('');
  const [sortColumn, setSortColumn] = useState<string>('title');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  // ---- CSV State ----
  const [csvPreview, setCsvPreview] = useState('');
  const [csvRowCount, setCsvRowCount] = useState(0);
  const [activeTab, setActiveTab] = useState('config');

  // ---- Timer for elapsed time ----
  useEffect(() => {
    if (jobStatus === 'running' || jobStatus === 'polling') {
      timerRef.current = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [jobStatus]);

  // ---- Cleanup polling on unmount ----
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // ---- Format elapsed time ----
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // ---- Computed Stats ----
  const stats: ResultStats = useMemo(() => {
    const total = results.length;
    const withRatings = results.filter((r) => r.totalScore !== null).length;
    const withWebsites = results.filter((r) => r.website).length;
    const withPhones = results.filter((r) => r.phones && r.phones.length > 0).length;
    const permanentlyClosed = results.filter((r) => r.permanentlyClosed).length;
    const temporarilyClosed = results.filter((r) => r.temporarilyClosed).length;
    const avgRating =
      withRatings > 0
        ? results
            .filter((r) => r.totalScore !== null)
            .reduce((sum, r) => sum + (r.totalScore || 0), 0) / withRatings
        : 0;
    return { total, withRatings, withWebsites, withPhones, permanentlyClosed, temporarilyClosed, averageRating: Math.round(avgRating * 10) / 10 };
  }, [results]);

  // ---- Filtered & Sorted Results ----
  const displayResults = useMemo(() => {
    let filtered = results;
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      filtered = results.filter(
        (r) =>
          r.title?.toLowerCase().includes(q) ||
          r.address?.toLowerCase().includes(q) ||
          r.city?.toLowerCase().includes(q) ||
          (r.categories || []).some((c) => c.toLowerCase().includes(q))
      );
    }
    // Sort
    const sorted = [...filtered].sort((a, b) => {
      let valA: string | number | null = '';
      let valB: string | number | null = '';
      switch (sortColumn) {
        case 'title':
          valA = a.title || '';
          valB = b.title || '';
          break;
        case 'city':
          valA = a.city || '';
          valB = b.city || '';
          break;
        case 'rating':
          valA = a.totalScore ?? 0;
          valB = b.totalScore ?? 0;
          break;
        case 'reviews':
          valA = a.reviewsCount ?? 0;
          valB = b.reviewsCount ?? 0;
          break;
        case 'status':
          valA = a.permanentlyClosed ? '2' : a.temporarilyClosed ? '1' : '0';
          valB = b.permanentlyClosed ? '2' : b.temporarilyClosed ? '1' : '0';
          break;
        default:
          valA = a.title || '';
          valB = b.title || '';
      }
      if (typeof valA === 'string' && typeof valB === 'string') {
        const cmp = valA.localeCompare(valB);
        return sortDir === 'desc' ? -cmp : cmp;
      }
      const numA = Number(valA) || 0;
      const numB = Number(valB) || 0;
      return sortDir === 'desc' ? numB - numA : numA - numB;
    });
    return sorted;
  }, [results, searchFilter, sortColumn, sortDir]);

  // ---- Toggle sort ----
  const handleSort = (col: string) => {
    if (sortColumn === col) {
      if (sortDir === 'asc') setSortDir('desc');
      else if (sortDir === 'desc') { setSortDir(null); setSortColumn('title'); }
    } else {
      setSortColumn(col);
      setSortDir('asc');
    }
  };

  // ---- Render sort indicator ----
  const SortIndicator = ({ col }: { col: string }) => {
    if (sortColumn !== col) return <ArrowUpDown className="ml-1 h-3 w-3 text-muted-foreground/50" />;
    if (sortDir === 'asc') return <ChevronUp className="ml-1 h-3 w-3 text-emerald-600" />;
    if (sortDir === 'desc') return <ChevronDown className="ml-1 h-3 w-3 text-emerald-600" />;
    return <ArrowUpDown className="ml-1 h-3 w-3 text-muted-foreground/50" />;
  };

  // ---- Select/Deselect ----
  const toggleSelectAll = () => {
    if (selectedIndices.size === results.length) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(results.map((_, i) => i)));
    }
  };

  const toggleSelect = (index: number) => {
    const next = new Set(selectedIndices);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setSelectedIndices(next);
  };

  // ---- Start Scraping ----
  const startScraping = useCallback(async () => {
    if (!config.apiToken.trim()) {
      toast({ title: 'API Token Required', description: 'Please enter your Apify API token', variant: 'destructive' });
      return;
    }
    setJobStatus('starting');
    setStatusMessage('Starting Apify scraping job...');
    setProgressValue(10);
    setElapsedTime(0);

    try {
      const response = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || 'Failed to start scraping job');
      }

      setRunId(data.runId);
      setJobStatus('running');
      setStatusMessage('Scraping job is running on Apify...');
      setProgressValue(25);
      toast({ title: 'Job Started', description: `Run ID: ${data.runId}` });

      // Start polling
      startPolling(data.runId);
    } catch (error) {
      setJobStatus('error');
      setStatusMessage(error instanceof Error ? error.message : 'Failed to start job');
      toast({ title: 'Error', description: error instanceof Error ? error.message : 'Failed to start job', variant: 'destructive' });
    }
  }, [config, toast]);

  // ---- Polling ----
  const startPolling = useCallback(
    (id: string) => {
      let pollCount = 0;
      pollingRef.current = setInterval(async () => {
        pollCount++;
        try {
          const response = await fetch(`/api/scrape/status?runId=${id}&apiToken=${config.apiToken}`);
          const data = await response.json();

          if (!data.success && data.status !== 'RUNNING') {
            throw new Error(data.message || 'Failed to check status');
          }

          const progress = Math.min(25 + pollCount * 3, 90);
          setProgressValue(progress);

          if (data.status === 'SUCCEEDED') {
            if (pollingRef.current) clearInterval(pollingRef.current);
            setDatasetId(data.datasetId);
            setJobStatus('polling');
            setStatusMessage('Job completed! Fetching results...');
            setProgressValue(95);
            fetchResults(data.datasetId);
          } else if (data.status === 'FAILED' || data.status === 'ABORTED' || data.status === 'TIMED-OUT') {
            if (pollingRef.current) clearInterval(pollingRef.current);
            setJobStatus('error');
            setStatusMessage(`Job ${data.status.toLowerCase()}. Please try again.`);
            setProgressValue(0);
            toast({ title: 'Job Failed', description: `The scraping job ${data.status.toLowerCase()}`, variant: 'destructive' });
          } else {
            setStatusMessage(`Scraping in progress... (elapsed: ${formatTime(elapsedTime + pollCount)})`);
          }
        } catch (error) {
          // Continue polling on transient errors
          console.error('Polling error:', error);
        }
      }, 5000);
    },
    [config.apiToken, elapsedTime, toast]
  );

  // ---- Fetch Results ----
  const fetchResults = useCallback(
    async (dsId: string) => {
      try {
        const response = await fetch(`/api/scrape/results?datasetId=${dsId}&apiToken=${config.apiToken}`);
        const data = await response.json();

        if (!data.success) {
          throw new Error(data.message || 'Failed to fetch results');
        }

        setResults(data.data);
        setSelectedIndices(new Set(data.data.map((_: ApifyPlaceResult, i: number) => i)));
        setJobStatus('completed');
        setProgressValue(100);
        setStatusMessage(`Successfully scraped ${data.count} places`);
        setActiveTab('results');
        toast({ title: 'Scraping Complete', description: `Found ${data.count} places` });
      } catch (error) {
        setJobStatus('error');
        setStatusMessage(error instanceof Error ? error.message : 'Failed to fetch results');
        toast({ title: 'Error', description: error instanceof Error ? error.message : 'Failed to fetch results', variant: 'destructive' });
      }
    },
    [config.apiToken, toast]
  );

  // ---- Load Demo Data (inline, no API call needed) ----
  const loadDemoData = useCallback(async () => {
    setJobStatus('running');
    setStatusMessage('Loading demo data...');
    setProgressValue(50);

    try {
      // Use inline demo data instead of API call for reliability
      const { DEMO_DATA } = await import('@/lib/demo-data');
      const data = DEMO_DATA;

      setResults(data);
      setSelectedIndices(new Set(data.map((_: ApifyPlaceResult, i: number) => i)));
      setJobStatus('completed');
      setProgressValue(100);
      setStatusMessage(`Loaded ${data.length} demo entries`);
      setActiveTab('results');
      toast({ title: 'Demo Data Loaded', description: `${data.length} New Zealand mosques loaded` });
    } catch (error) {
      setJobStatus('error');
      setStatusMessage(error instanceof Error ? error.message : 'Failed to load demo data');
      toast({ title: 'Error', description: 'Failed to load demo data', variant: 'destructive' });
    }
  }, [toast]);

  // ---- Generate CSV (inline, no API call needed) ----
  const generateCsv = useCallback(async () => {
    const indices = selectedIndices.size > 0 ? Array.from(selectedIndices) : results.map((_, i) => i);
    try {
      // Use inline CSV conversion instead of API call for reliability
      const { convertToGeoDirectoryCSV } = await import('@/lib/csv-convert');
      const filteredResults = indices.map(i => results[i]).filter(Boolean);
      const { csv, rowCount } = convertToGeoDirectoryCSV(filteredResults);

      setCsvPreview(csv);
      setCsvRowCount(rowCount);
      setActiveTab('csv');
      toast({ title: 'CSV Generated', description: `${rowCount} rows ready for GeoDirectory` });
    } catch (error) {
      toast({ title: 'Error', description: error instanceof Error ? error.message : 'Failed to generate CSV', variant: 'destructive' });
    }
  }, [results, selectedIndices, toast]);

  // ---- Download CSV ----
  const downloadCsv = useCallback(() => {
    if (!csvPreview) return;
    const blob = new Blob([csvPreview], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nz-mosques-geodirectory-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({ title: 'Downloaded', description: 'GeoDirectory CSV file downloaded' });
  }, [csvPreview, toast]);

  // ---- Download Raw JSON ----
  const downloadJson = useCallback(() => {
    const filteredResults = selectedIndices.size > 0
      ? selectedIndices.size === results.length
        ? results
        : Array.from(selectedIndices).map((i) => results[i]).filter(Boolean)
      : results;
    const blob = new Blob([JSON.stringify(filteredResults, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nz-mosques-raw-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({ title: 'Downloaded', description: 'Raw JSON file downloaded' });
  }, [results, selectedIndices, toast]);

  // ---- Reset ----
  const resetAll = useCallback(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    setJobStatus('idle');
    setRunId('');
    setDatasetId('');
    setStatusMessage('');
    setProgressValue(0);
    setElapsedTime(0);
    setResults([]);
    setSelectedIndices(new Set());
    setSearchFilter('');
    setCsvPreview('');
    setCsvRowCount(0);
    setActiveTab('config');
  }, []);

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-emerald-50/40 via-white to-teal-50/30">
      {/* ============ HEADER ============ */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-xl text-white shadow-lg shadow-emerald-600/20">
              <MosqueIcon className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                NZ Mosques Scraper
              </h1>
              <p className="text-sm text-muted-foreground">
                Google Maps → GeoDirectory CSV Conversion Tool
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {jobStatus !== 'idle' && (
                <Button variant="outline" size="sm" onClick={resetAll} className="gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
              <Badge variant="outline" className="hidden sm:flex gap-1 px-3 py-1 text-xs border-emerald-200 text-emerald-700 bg-emerald-50">
                <Zap className="h-3 w-3" />
                Apify Powered
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* ============ MAIN CONTENT ============ */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 max-w-md">
            <TabsTrigger value="config" className="gap-1.5">
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Configure</span>
            </TabsTrigger>
            <TabsTrigger value="results" className="gap-1.5" disabled={results.length === 0}>
              <Database className="h-4 w-4" />
              <span className="hidden sm:inline">Results</span>
              {results.length > 0 && (
                <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs bg-emerald-100 text-emerald-700">
                  {results.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="csv" className="gap-1.5" disabled={!csvPreview}>
              <FileDown className="h-4 w-4" />
              <span className="hidden sm:inline">CSV Export</span>
            </TabsTrigger>
          </TabsList>

          {/* ============ CONFIG TAB ============ */}
          <TabsContent value="config" className="space-y-6">
            {/* Configuration Panel */}
            <Card className="border-emerald-200/60 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-100 rounded-lg">
                    <Globe className="h-4 w-4 text-emerald-700" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Scraping Configuration</CardTitle>
                    <CardDescription>Configure your Apify Google Maps scraper settings</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* API Token */}
                <div className="space-y-2">
                  <Label htmlFor="apiToken" className="text-sm font-medium">
                    Apify API Token <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="apiToken"
                      type={showApiToken ? 'text' : 'password'}
                      placeholder="Enter your Apify API token"
                      value={config.apiToken}
                      onChange={(e) => setConfig((c) => ({ ...c, apiToken: e.target.value }))}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowApiToken(!showApiToken)}
                    >
                      {showApiToken ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Get your API token from{' '}
                    <a href="https://console.apify.com/settings/integrations" target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline">
                      Apify Console → Integrations
                    </a>
                  </p>
                </div>

                <Separator />

                {/* Search Terms */}
                <div className="space-y-2">
                  <Label htmlFor="searchTerms" className="text-sm font-medium">Search Terms</Label>
                  <Input
                    id="searchTerms"
                    placeholder="mosque, masjid, islamic centre"
                    value={config.searchTerms}
                    onChange={(e) => setConfig((c) => ({ ...c, searchTerms: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Comma-separated search terms for Google Maps</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Location */}
                  <div className="space-y-2">
                    <Label htmlFor="location" className="text-sm font-medium">Location</Label>
                    <Input
                      id="location"
                      placeholder="New Zealand"
                      value={config.location}
                      onChange={(e) => setConfig((c) => ({ ...c, location: e.target.value }))}
                    />
                  </div>

                  {/* Country Code */}
                  <div className="space-y-2">
                    <Label htmlFor="countryCode" className="text-sm font-medium">Country Code</Label>
                    <Select
                      value={config.countryCode}
                      onValueChange={(v) => setConfig((c) => ({ ...c, countryCode: v }))}
                    >
                      <SelectTrigger id="countryCode">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nz">🇳🇿 NZ - New Zealand</SelectItem>
                        <SelectItem value="au">🇦🇺 AU - Australia</SelectItem>
                        <SelectItem value="gb">🇬🇧 GB - United Kingdom</SelectItem>
                        <SelectItem value="us">🇺🇸 US - United States</SelectItem>
                        <SelectItem value="ca">🇨🇦 CA - Canada</SelectItem>
                        <SelectItem value="my">🇲🇾 MY - Malaysia</SelectItem>
                        <SelectItem value="sg">🇸🇬 SG - Singapore</SelectItem>
                        <SelectItem value="ae">🇦🇪 AE - United Arab Emirates</SelectItem>
                        <SelectItem value="sa">🇸🇦 SA - Saudi Arabia</SelectItem>
                        <SelectItem value="tr">🇹🇷 TR - Turkey</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Language */}
                  <div className="space-y-2">
                    <Label htmlFor="language" className="text-sm font-medium">Language</Label>
                    <Select
                      value={config.language}
                      onValueChange={(v) => setConfig((c) => ({ ...c, language: v }))}
                    >
                      <SelectTrigger id="language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="ar">Arabic</SelectItem>
                        <SelectItem value="ms">Malay</SelectItem>
                        <SelectItem value="tr">Turkish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="de">German</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Max Results */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">
                      Max Results per Search: <span className="text-emerald-600 font-bold">{config.maxResults}</span>
                    </Label>
                    <Slider
                      value={[config.maxResults]}
                      onValueChange={(v) => setConfig((c) => ({ ...c, maxResults: v[0] }))}
                      min={10}
                      max={2000}
                      step={10}
                      className="py-2"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>10</span>
                      <span>2000</span>
                    </div>
                  </div>
                </div>

                {/* Scrape Detail */}
                <div className="flex items-center justify-between rounded-lg border p-4 bg-emerald-50/30">
                  <div className="space-y-0.5">
                    <Label htmlFor="scrapeDetail" className="text-sm font-medium">Scrape Place Detail Pages</Label>
                    <p className="text-xs text-muted-foreground">Gets more data but takes longer and uses more credits</p>
                  </div>
                  <Switch
                    id="scrapeDetail"
                    checked={config.scrapeDetail}
                    onCheckedChange={(v) => setConfig((c) => ({ ...c, scrapeDetail: v }))}
                  />
                </div>

                <Separator />

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    onClick={startScraping}
                    disabled={jobStatus === 'running' || jobStatus === 'starting' || jobStatus === 'polling'}
                    className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20"
                    size="lg"
                  >
                    {(jobStatus === 'running' || jobStatus === 'starting' || jobStatus === 'polling') ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    Start Scraping
                  </Button>
                  <Button
                    onClick={loadDemoData}
                    variant="outline"
                    disabled={jobStatus === 'running' || jobStatus === 'starting' || jobStatus === 'polling'}
                    className="flex-1 gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    size="lg"
                  >
                    <Database className="h-4 w-4" />
                    Load Demo Data
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Progress Section */}
            {(jobStatus === 'starting' || jobStatus === 'running' || jobStatus === 'polling') && (
              <Card className="border-emerald-200/60 shadow-sm">
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{statusMessage}</p>
                      <p className="text-xs text-muted-foreground">
                        Elapsed: {formatTime(elapsedTime)} • Run ID: {runId || 'Starting...'}
                      </p>
                    </div>
                    <Badge variant="outline" className="border-emerald-200 text-emerald-700">
                      {jobStatus === 'starting' ? 'Starting' : 'Running'}
                    </Badge>
                  </div>
                  <Progress value={progressValue} className="h-2" />
                  <p className="text-xs text-muted-foreground text-center">
                    Scraping typically takes 2-5 minutes depending on the number of results
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Completed status */}
            {jobStatus === 'completed' && results.length > 0 && (
              <Card className="border-emerald-200/60 shadow-sm bg-emerald-50/30">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{statusMessage}</p>
                      <p className="text-xs text-muted-foreground">
                        {stats.total} total places • {stats.withRatings} with ratings • {stats.withWebsites} with websites
                      </p>
                    </div>
                    <Button onClick={() => setActiveTab('results')} variant="outline" size="sm" className="gap-1.5 border-emerald-200 text-emerald-700">
                      View Results
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Error status */}
            {jobStatus === 'error' && (
              <Card className="border-red-200 shadow-sm bg-red-50/30">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <XCircle className="h-8 w-8 text-red-600" />
                    <div className="flex-1">
                      <p className="font-medium text-sm text-red-800">{statusMessage}</p>
                      <p className="text-xs text-red-600">Please check your API token and try again</p>
                    </div>
                    <Button onClick={resetAll} variant="outline" size="sm" className="gap-1.5 border-red-200 text-red-700">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Info Cards */}
            {jobStatus === 'idle' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="border-emerald-200/40 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="pt-6 text-center">
                    <div className="mx-auto mb-3 p-3 bg-emerald-100 rounded-xl w-fit">
                      <Search className="h-6 w-6 text-emerald-700" />
                    </div>
                    <h3 className="font-semibold text-sm">1. Configure</h3>
                    <p className="text-xs text-muted-foreground mt-1">Set your Apify token, search terms, and location</p>
                  </CardContent>
                </Card>
                <Card className="border-emerald-200/40 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="pt-6 text-center">
                    <div className="mx-auto mb-3 p-3 bg-teal-100 rounded-xl w-fit">
                      <MapPin className="h-6 w-6 text-teal-700" />
                    </div>
                    <h3 className="font-semibold text-sm">2. Scrape</h3>
                    <p className="text-xs text-muted-foreground mt-1">Apify scrapes Google Maps for mosque data</p>
                  </CardContent>
                </Card>
                <Card className="border-emerald-200/40 shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="pt-6 text-center">
                    <div className="mx-auto mb-3 p-3 bg-green-100 rounded-xl w-fit">
                      <FileDown className="h-6 w-6 text-green-700" />
                    </div>
                    <h3 className="font-semibold text-sm">3. Export</h3>
                    <p className="text-xs text-muted-foreground mt-1">Convert & download GeoDirectory CSV</p>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          {/* ============ RESULTS TAB ============ */}
          <TabsContent value="results" className="space-y-6">
            {/* Stats Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <Card className="border-emerald-200/40 shadow-sm">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-700">{stats.total}</p>
                  <p className="text-xs text-muted-foreground">Total Places</p>
                </CardContent>
              </Card>
              <Card className="border-emerald-200/40 shadow-sm">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-700">{stats.withRatings}</p>
                  <p className="text-xs text-muted-foreground">With Ratings</p>
                </CardContent>
              </Card>
              <Card className="border-emerald-200/40 shadow-sm">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-700">{stats.averageRating}</p>
                  <p className="text-xs text-muted-foreground">Avg Rating</p>
                </CardContent>
              </Card>
              <Card className="border-emerald-200/40 shadow-sm">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-700">{stats.withWebsites}</p>
                  <p className="text-xs text-muted-foreground">Websites</p>
                </CardContent>
              </Card>
              <Card className="border-emerald-200/40 shadow-sm">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-700">{stats.withPhones}</p>
                  <p className="text-xs text-muted-foreground">Phones</p>
                </CardContent>
              </Card>
              <Card className="border-red-200/40 shadow-sm">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-red-600">{stats.permanentlyClosed}</p>
                  <p className="text-xs text-muted-foreground">Perm. Closed</p>
                </CardContent>
              </Card>
              <Card className="border-amber-200/40 shadow-sm">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-amber-600">{stats.temporarilyClosed}</p>
                  <p className="text-xs text-muted-foreground">Temp. Closed</p>
                </CardContent>
              </Card>
            </div>

            {/* Action Bar */}
            <Card className="border-emerald-200/60 shadow-sm">
              <CardContent className="py-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by name, city, address..."
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-muted-foreground">
                      {selectedIndices.size} of {results.length} selected
                    </span>
                    <Button variant="outline" size="sm" onClick={toggleSelectAll} className="gap-1.5 text-xs">
                      <Check className="h-3 w-3" />
                      {selectedIndices.size === results.length ? 'Deselect All' : 'Select All'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={generateCsv}
                      disabled={selectedIndices.size === 0}
                      className="gap-1.5 text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    >
                      <FileDown className="h-3 w-3" />
                      Generate CSV
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadJson}
                      disabled={selectedIndices.size === 0}
                      className="gap-1.5 text-xs"
                    >
                      <FileJson className="h-3 w-3" />
                      Export JSON
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Results Table */}
            <Card className="border-emerald-200/60 shadow-sm">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-emerald-50/50 hover:bg-emerald-50/50">
                        <TableHead className="w-10">
                          <Checkbox
                            checked={selectedIndices.size === results.length && results.length > 0}
                            onCheckedChange={toggleSelectAll}
                          />
                        </TableHead>
                        <TableHead className="cursor-pointer select-none" onClick={() => handleSort('title')}>
                          <div className="flex items-center">Name <SortIndicator col="title" /></div>
                        </TableHead>
                        <TableHead className="hidden md:table-cell">Address</TableHead>
                        <TableHead className="cursor-pointer select-none" onClick={() => handleSort('city')}>
                          <div className="flex items-center">City <SortIndicator col="city" /></div>
                        </TableHead>
                        <TableHead className="cursor-pointer select-none text-center" onClick={() => handleSort('rating')}>
                          <div className="flex items-center justify-center">Rating <SortIndicator col="rating" /></div>
                        </TableHead>
                        <TableHead className="cursor-pointer select-none text-center hidden sm:table-cell" onClick={() => handleSort('reviews')}>
                          <div className="flex items-center justify-center">Reviews <SortIndicator col="reviews" /></div>
                        </TableHead>
                        <TableHead className="hidden lg:table-cell">Phone</TableHead>
                        <TableHead className="hidden lg:table-cell">Website</TableHead>
                        <TableHead className="cursor-pointer select-none text-center" onClick={() => handleSort('status')}>
                          <div className="flex items-center justify-center">Status <SortIndicator col="status" /></div>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayResults.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                            <div className="flex flex-col items-center gap-2">
                              <Building2 className="h-8 w-8 text-muted-foreground/40" />
                              <p>No results found</p>
                              {searchFilter && <p className="text-xs">Try adjusting your search filter</p>}
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        displayResults.map((place) => {
                          const originalIndex = results.indexOf(place);
                          const isSelected = selectedIndices.has(originalIndex);
                          return (
                            <TableRow
                              key={place.placeId}
                              className={`hover:bg-emerald-50/30 transition-colors ${isSelected ? 'bg-emerald-50/50' : ''}`}
                            >
                              <TableCell>
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() => toggleSelect(originalIndex)}
                                />
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="p-1 bg-emerald-100 rounded-md">
                                    <MosqueIcon className="h-4 w-4 text-emerald-700" />
                                  </div>
                                  <div>
                                    <p className="font-medium text-sm">{place.title}</p>
                                    {place.categoryName && (
                                      <p className="text-xs text-muted-foreground">{place.categoryName}</p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="hidden md:table-cell">
                                <p className="text-xs text-muted-foreground max-w-[200px] truncate" title={place.address || ''}>
                                  {place.address || '—'}
                                </p>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3 text-emerald-500" />
                                  <span className="text-sm">{place.city || '—'}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                {place.totalScore !== null ? (
                                  <div className="flex items-center justify-center gap-1">
                                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                    <span className="text-sm font-medium">{place.totalScore}</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center hidden sm:table-cell">
                                <span className="text-sm">{place.reviewsCount ?? '—'}</span>
                              </TableCell>
                              <TableCell className="hidden lg:table-cell">
                                {place.phones && place.phones.length > 0 ? (
                                  <div className="flex items-center gap-1">
                                    <Phone className="h-3 w-3 text-emerald-500" />
                                    <span className="text-xs">{place.phones[0]}</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell className="hidden lg:table-cell">
                                {place.website ? (
                                  <a
                                    href={place.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-xs text-emerald-600 hover:underline"
                                  >
                                    <Globe className="h-3 w-3" />
                                    <span className="truncate max-w-[120px]">Visit</span>
                                  </a>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">
                                {place.permanentlyClosed ? (
                                  <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Closed</Badge>
                                ) : place.temporarilyClosed ? (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-300 text-amber-700 bg-amber-50">Temp Closed</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-300 text-emerald-700 bg-emerald-50">Open</Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
                {displayResults.length > 0 && (
                  <div className="p-3 border-t bg-emerald-50/30 text-center">
                    <p className="text-xs text-muted-foreground">
                      Showing {displayResults.length} of {results.length} results
                      {searchFilter && ` (filtered by "${searchFilter}")`}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Map Preview (Simplified) */}
            <Card className="border-emerald-200/60 shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Map className="h-4 w-4 text-emerald-600" />
                  <CardTitle className="text-sm">Location Overview</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                  {displayResults.slice(0, 30).map((place) => (
                    <div
                      key={place.placeId}
                      className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50/50 hover:bg-emerald-50 transition-colors"
                    >
                      <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{place.title}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {place.location?.lat.toFixed(4)}, {place.location?.lng.toFixed(4)}
                          {place.city && ` • ${place.city}`}
                        </p>
                      </div>
                    </div>
                  ))}
                  {displayResults.length > 30 && (
                    <p className="text-xs text-muted-foreground p-2 text-center col-span-full">
                      And {displayResults.length - 30} more locations...
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ============ CSV TAB ============ */}
          <TabsContent value="csv" className="space-y-6">
            {/* CSV Info */}
            <Card className="border-emerald-200/60 shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <FileDown className="h-4 w-4 text-emerald-600" />
                  <div>
                    <CardTitle className="text-lg">GeoDirectory CSV Export</CardTitle>
                    <CardDescription>WordPress GeoDirectory plugin import format</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">
                    {csvRowCount} Rows
                  </Badge>
                  <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">
                    16 Columns
                  </Badge>
                  <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">
                    UTF-8
                  </Badge>
                </div>

                {/* Column Mapping */}
                <div className="rounded-lg border bg-white p-4">
                  <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                    <Info className="h-4 w-4 text-emerald-600" />
                    Column Mapping
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      ['post_title', 'title'],
                      ['post_content', 'categories + address + rating'],
                      ['post_status', '"publish"'],
                      ['post_address', 'address'],
                      ['post_city', 'city'],
                      ['post_latitude', 'location.lat'],
                      ['post_longitude', 'location.lng'],
                      ['post_tags', 'categories (comma-separated)'],
                      ['post_category', 'categoryName / "Mosques"'],
                      ['post_phone', 'phones[0]'],
                      ['post_website', 'website'],
                      ['post_zip', 'postalCode'],
                      ['post_country', '"New Zealand"'],
                      ['post_region', 'state'],
                      ['post_featured_image', 'imageUrl'],
                      ['post_hours', 'openingHours (formatted)'],
                    ].map(([col, mapping]) => (
                      <div key={col} className="flex items-center gap-2">
                        <code className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded font-mono">{col}</code>
                        <span className="text-muted-foreground">←</span>
                        <span className="text-muted-foreground">{mapping}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Download Buttons */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button onClick={downloadCsv} className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20" size="lg">
                    <Download className="h-4 w-4" />
                    Download GeoDirectory CSV
                  </Button>
                  <Button onClick={generateCsv} variant="outline" className="flex-1 gap-2" size="lg">
                    <RefreshCw className="h-4 w-4" />
                    Regenerate CSV
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* CSV Preview */}
            {csvPreview && (
              <Card className="border-emerald-200/60 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">CSV Preview</CardTitle>
                  <CardDescription>First 10 rows of the generated CSV</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-96 w-full rounded-lg border bg-gray-50">
                    <pre className="p-4 text-xs font-mono text-gray-700 whitespace-pre overflow-x-auto">
                      {csvPreview.split('\n').slice(0, 11).join('\n')}
                      {csvPreview.split('\n').length > 11 && '\n... (truncated)'}
                    </pre>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* ============ FOOTER ============ */}
      <footer className="border-t bg-white/80 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MosqueIcon className="h-4 w-4 text-emerald-600" />
              <span>NZ Mosques Scraper</span>
              <span className="text-muted-foreground/40">•</span>
              <span>Google Maps → GeoDirectory CSV</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <a
                href="https://apify.com/compass/crawler-google-places"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-emerald-600 transition-colors flex items-center gap-1"
              >
                <ExternalLink className="h-3 w-3" />
                Apify Scraper
              </a>
              <a
                href="https://wpgeodirectory.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-emerald-600 transition-colors flex items-center gap-1"
              >
                <ExternalLink className="h-3 w-3" />
                GeoDirectory Plugin
              </a>
              <span>Built with Next.js & shadcn/ui</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
