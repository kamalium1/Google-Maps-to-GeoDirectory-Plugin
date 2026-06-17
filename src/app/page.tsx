'use client';

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  MapPin, Download, Search, Globe, Phone, Star, Clock, Eye, EyeOff,
  Play, Loader2, CheckCircle2, XCircle, AlertTriangle, Building2,
  FileDown, FileJson, ArrowUpDown, ChevronUp, ChevronDown, ExternalLink,
  RefreshCw, Zap, Database, Map as MapIcon, Info, X, Check, FileSpreadsheet,
  Filter, BarChart3, LayoutGrid, List, Globe2, Sparkles, Copy, ClipboardCheck,
  ArrowLeftRight, Pencil, Save, XCircle as CancelIcon, Contact,
  Upload, Printer, Shield, AlertCircle, CheckCircle, MapPinned, Users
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { MosqueMap } from '@/components/MosqueMap';
import { MosqueDetailDialog } from '@/components/MosqueDetailDialog';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BismillahHeader } from '@/components/BismillahHeader';
import { IslamicPattern } from '@/components/IslamicPattern';
import { FadeInUp, FadeIn, StaggerContainer, ScaleIn } from '@/components/MotionWrapper';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { StatisticsDashboard } from '@/components/StatisticsDashboard';
import { MosqueComparison } from '@/components/MosqueComparison';
import { PrayerTimes } from '@/components/PrayerTimes';
import { BulkEditDialog } from '@/components/BulkEditDialog';
import { CsvImportMerge } from '@/components/CsvImportMerge';
import { convertToGeoDirectoryCSV } from '@/lib/csv-convert';
import { convertToKML, convertToGeoJSON, convertToVCard } from '@/lib/export-utils';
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
type ViewMode = 'table' | 'grid';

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
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');

  // ---- Detail Dialog State ----
  const [detailPlace, setDetailPlace] = useState<ApifyPlaceResult | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // ---- Comparison Dialog State ----
  const [comparisonOpen, setComparisonOpen] = useState(false);

  // ---- Inline Editing State ----
  const [editingCell, setEditingCell] = useState<{ index: number; field: string } | null>(null);
  const [editingValue, setEditingValue] = useState('');

  // ---- Bulk Edit State ----
  const [bulkEditOpen, setBulkEditOpen] = useState(false);

  // ---- CSV State ----
  const [csvPreview, setCsvPreview] = useState('');
  const [csvRowCount, setCsvRowCount] = useState(0);
  const [activeTab, setActiveTab] = useState('config');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // ---- Data Validation State ----
  const [showValidation, setShowValidation] = useState(false);

  // ---- Import State ----
  const [showImport, setShowImport] = useState(false);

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

  // ---- Region data ----
  const regionData = useMemo(() => {
    const regions = new Map<string, { count: number; withRating: number; avgRating: number }>();
    results.forEach((r) => {
      const region = r.state || 'Unknown';
      const existing = regions.get(region) || { count: 0, withRating: 0, avgRating: 0 };
      existing.count++;
      if (r.totalScore !== null) {
        existing.withRating++;
        existing.avgRating += r.totalScore || 0;
      }
      regions.set(region, existing);
    });
    // Calculate averages
    regions.forEach((val) => {
      if (val.withRating > 0) val.avgRating = Math.round((val.avgRating / val.withRating) * 10) / 10;
    });
    return Array.from(regions.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.count - a.count);
  }, [results]);

  // ---- Filtered & Sorted Results ----
  const displayResults = useMemo(() => {
    let filtered = results;
    if (selectedRegion !== 'all') {
      filtered = filtered.filter((r) => (r.state || 'Unknown') === selectedRegion);
    }
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      filtered = filtered.filter(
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
  }, [results, searchFilter, sortColumn, sortDir, selectedRegion]);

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

  // ---- Download helper ----
  const downloadFile = useCallback((content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  // ---- Copy to Clipboard ----
  const copyToClipboard = useCallback(async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      toast({ title: 'Copied!', description: `${label} copied to clipboard` });
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast({ title: 'Error', description: 'Failed to copy to clipboard', variant: 'destructive' });
    }
  }, [toast]);

  // ---- Download CSV ----
  const downloadCsv = useCallback(() => {
    if (!csvPreview) return;
    downloadFile(csvPreview, `nz-mosques-geodirectory-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8;');
    toast({ title: 'Downloaded', description: 'GeoDirectory CSV file downloaded' });
  }, [csvPreview, downloadFile, toast]);

  // ---- Download Raw JSON ----
  const downloadJson = useCallback(() => {
    const filteredResults = selectedIndices.size > 0
      ? selectedIndices.size === results.length
        ? results
        : Array.from(selectedIndices).map((i) => results[i]).filter(Boolean)
      : results;
    downloadFile(JSON.stringify(filteredResults, null, 2), `nz-mosques-raw-${new Date().toISOString().split('T')[0]}.json`, 'application/json');
    toast({ title: 'Downloaded', description: 'Raw JSON file downloaded' });
  }, [results, selectedIndices, downloadFile, toast]);

  // ---- Download KML ----
  const downloadKml = useCallback(() => {
    const indices = selectedIndices.size > 0 ? Array.from(selectedIndices) : results.map((_, i) => i);
    const filteredResults = indices.map(i => results[i]).filter(Boolean);
    const kml = convertToKML(filteredResults);
    downloadFile(kml, `nz-mosques-${new Date().toISOString().split('T')[0]}.kml`, 'application/vnd.google-earth.kml+xml');
    toast({ title: 'Downloaded', description: 'KML file for Google Earth downloaded' });
  }, [results, selectedIndices, downloadFile, toast]);

  // ---- Download GeoJSON ----
  const downloadGeoJson = useCallback(() => {
    const indices = selectedIndices.size > 0 ? Array.from(selectedIndices) : results.map((_, i) => i);
    const filteredResults = indices.map(i => results[i]).filter(Boolean);
    const geojson = convertToGeoJSON(filteredResults);
    downloadFile(geojson, `nz-mosques-${new Date().toISOString().split('T')[0]}.geojson`, 'application/geo+json');
    toast({ title: 'Downloaded', description: 'GeoJSON file downloaded' });
  }, [results, selectedIndices, downloadFile, toast]);

  // ---- Open detail dialog ----
  const openDetail = useCallback((place: ApifyPlaceResult) => {
    setDetailPlace(place);
    setDetailOpen(true);
  }, []);

  // ---- Inline Editing Handlers ----
  const startEditing = useCallback((index: number, field: string, currentValue: string) => {
    setEditingCell({ index, field });
    setEditingValue(currentValue);
  }, []);

  const saveEdit = useCallback(() => {
    if (!editingCell) return;
    const { index, field } = editingCell;
    setResults((prev) => {
      const next = [...prev];
      const item = { ...next[index] };
      // Type-safe field update
      (item as Record<string, unknown>)[field] = field === 'totalScore' ? parseFloat(editingValue) || 0 : editingValue;
      next[index] = item;
      return next;
    });
    setEditingCell(null);
    setEditingValue('');
    toast({ title: 'Updated', description: 'Field updated successfully' });
  }, [editingCell, editingValue, toast]);

  const cancelEdit = useCallback(() => {
    setEditingCell(null);
    setEditingValue('');
  }, []);

  // ---- Download vCard ----
  const downloadVCard = useCallback(() => {
    const indices = selectedIndices.size > 0 ? Array.from(selectedIndices) : results.map((_, i) => i);
    const filteredResults = indices.map(i => results[i]).filter(Boolean);
    const vcards = filteredResults.map(p => convertToVCard(p)).join('\r\n');
    downloadFile(vcards, `nz-mosques-contacts-${new Date().toISOString().split('T')[0]}.vcf`, 'text/vcard');
    toast({ title: 'Downloaded', description: 'vCard contacts file downloaded' });
  }, [results, selectedIndices, downloadFile, toast]);

  // ---- Auto-generate CSV when Export tab opened ----
  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
    if (tab === 'csv' && results.length > 0 && !csvPreview) {
      const indices = selectedIndices.size > 0 ? Array.from(selectedIndices) : results.map((_, i) => i);
      const filteredResults = indices.map(i => results[i]).filter(Boolean);
      const { csv, rowCount } = convertToGeoDirectoryCSV(filteredResults);
      setCsvPreview(csv);
      setCsvRowCount(rowCount);
    }
  }, [results, selectedIndices, csvPreview]);

  // ---- Bulk Edit Handler ----
  const handleBulkEdit = useCallback((field: string, value: string) => {
    setResults((prev) => {
      const next = [...prev];
      selectedIndices.forEach((index) => {
        const item = { ...next[index] };
        if (field === 'phones') {
          item.phones = [value];
        } else {
          (item as Record<string, unknown>)[field] = value;
        }
        next[index] = item;
      });
      return next;
    });
    setBulkEditOpen(false);
    toast({ title: 'Bulk Updated', description: `${selectedIndices.size} entries updated` });
  }, [selectedIndices, toast]);

  // ---- Data Validation Helpers ----
  const validateCoordinates = (place: ApifyPlaceResult): 'valid' | 'warning' | 'error' => {
    if (!place.location) return 'error';
    const { lat, lng } = place.location;
    if (lat === 0 && lng === 0) return 'error';
    if (lat < -47 || lat > -34 || lng < 166 || lng > 179) return 'warning'; // Outside NZ bounds
    return 'valid';
  };

  const validatePhone = (place: ApifyPlaceResult): 'valid' | 'warning' | 'error' => {
    if (!place.phones || place.phones.length === 0) return 'warning';
    const phone = place.phones[0];
    if (/^\+64/.test(phone)) return 'valid';
    return 'warning';
  };

  const validateWebsite = (place: ApifyPlaceResult): 'valid' | 'warning' | 'error' => {
    if (!place.website) return 'warning';
    try { new URL(place.website); return 'valid'; } catch { return 'error'; }
  };

  // ---- Print Report ----
  const printReport = useCallback(() => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const selectedData = selectedIndices.size > 0
      ? Array.from(selectedIndices).map(i => results[i]).filter(Boolean)
      : results;
    const html = `<!DOCTYPE html>
<html><head><title>GeoDirectory WP Report</title>
<style>
  body { font-family: Arial, sans-serif; margin: 20px; color: #1a1a1a; }
  h1 { color: #047857; border-bottom: 2px solid #047857; padding-bottom: 8px; }
  h2 { color: #0d9488; margin-top: 24px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12px; }
  th { background: #ecfdf5; color: #047857; padding: 8px; text-align: left; border: 1px solid #d1fae5; }
  td { padding: 6px 8px; border: 1px solid #e5e7eb; }
  tr:nth-child(even) { background: #f9fafb; }
  .stats { display: flex; gap: 24px; margin: 16px 0; }
  .stat { text-align: center; }
  .stat-value { font-size: 24px; font-weight: bold; color: #047857; }
  .stat-label { font-size: 11px; color: #6b7280; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 600; }
  .badge-open { background: #ecfdf5; color: #047857; }
  .badge-closed { background: #fef2f2; color: #dc2626; }
  .footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; }
  @media print { body { margin: 0; } }
</style></head><body>
<h1>🕌 New Zealand Mosques & Islamic Centres Report</h1>
<p>Generated: ${new Date().toLocaleDateString('en-NZ', { year: 'numeric', month: 'long', day: 'numeric' })} | Total: ${selectedData.length} places</p>
<div class="stats">
  <div class="stat"><div class="stat-value">${selectedData.length}</div><div class="stat-label">Total Places</div></div>
  <div class="stat"><div class="stat-value">${selectedData.filter(r => r.totalScore !== null).length}</div><div class="stat-label">With Ratings</div></div>
  <div class="stat"><div class="stat-value">${selectedData.filter(r => r.totalScore).length > 0 ? (selectedData.filter(r => r.totalScore).reduce((s,r) => s + (r.totalScore||0), 0) / selectedData.filter(r => r.totalScore).length).toFixed(1) : '0'}</div><div class="stat-label">Avg Rating</div></div>
  <div class="stat"><div class="stat-value">${selectedData.filter(r => r.website).length}</div><div class="stat-label">With Website</div></div>
  <div class="stat"><div class="stat-value">${selectedData.filter(r => r.phones?.length > 0).length}</div><div class="stat-label">With Phone</div></div>
</div>
<table>
  <thead><tr><th>#</th><th>Name</th><th>City</th><th>Region</th><th>Rating</th><th>Phone</th><th>Status</th></tr></thead>
  <tbody>${selectedData.map((r, i) => `<tr><td>${i+1}</td><td>${r.title||'—'}</td><td>${r.city||'—'}</td><td>${r.state||'—'}</td><td>${r.totalScore ?? '—'}</td><td>${r.phones?.[0]||'—'}</td><td><span class="badge ${r.permanentlyClosed ? 'badge-closed' : 'badge-open'}">${r.permanentlyClosed ? 'Closed' : r.temporarilyClosed ? 'Temp. Closed' : 'Open'}</span></td></tr>`).join('')}</tbody>
</table>
<div class="footer">Google Maps to GeoDirectory WP | Generated with Apify</div>
</body></html>`;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  }, [results, selectedIndices]);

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
    setSelectedRegion('all');
    setShowValidation(false);
    setShowImport(false);
  }, []);

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <TooltipProvider>
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-emerald-50/40 via-white to-teal-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/20">
        {/* ============ HEADER ============ */}
        <header className="border-b bg-white/80 dark:bg-gray-900/80 backdrop-blur-md sticky top-0 z-50 shadow-sm relative overflow-hidden">
          <IslamicPattern className="absolute inset-0 w-full h-full opacity-[0.03] pointer-events-none" />
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 relative">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl text-white shadow-lg shadow-emerald-600/25 transition-transform hover:scale-105 hover:rotate-3">
                <MosqueIcon className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-400 dark:to-teal-300 bg-clip-text text-transparent">
                  Google Maps to GeoDirectory WP
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Scrape Google Maps → WordPress GeoDirectory CSV
                </p>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <ThemeToggle />
                {jobStatus !== 'idle' && (
                  <Button variant="outline" size="sm" onClick={resetAll} className="gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                )}
                <Badge variant="outline" className="hidden sm:flex gap-1 px-3 py-1 text-xs border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30">
                  <Zap className="h-3 w-3" />
                  Apify Powered
                </Badge>
              </div>
            </div>
          </div>
        </header>

        {/* ============ MAIN CONTENT ============ */}
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
          <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
            <TabsList className="grid w-full grid-cols-5 max-w-xl">
              <TabsTrigger value="config" className="gap-1.5">
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Configure</span>
              </TabsTrigger>
              <TabsTrigger value="results" className="gap-1.5" disabled={results.length === 0}>
                <Database className="h-4 w-4" />
                <span className="hidden sm:inline">Results</span>
                {results.length > 0 && (
                  <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                    {results.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="dashboard" className="gap-1.5" disabled={results.length === 0}>
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </TabsTrigger>
              <TabsTrigger value="map" className="gap-1.5" disabled={results.length === 0}>
                <MapIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Map</span>
              </TabsTrigger>
              <TabsTrigger value="csv" className="gap-1.5" disabled={results.length === 0}>
                <FileDown className="h-4 w-4" />
                <span className="hidden sm:inline">Export</span>
              </TabsTrigger>
            </TabsList>

            {/* ============ CONFIG TAB ============ */}
            <TabsContent value="config" className="space-y-6">
              {/* Configuration Panel */}
              <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
                <CardHeader className="pb-4">
                  <BismillahHeader className="mb-3" />
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-emerald-100 dark:bg-emerald-900/50 rounded-lg">
                      <Globe className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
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
                      <a href="https://console.apify.com/settings/integrations" target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 hover:underline">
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
                        Max Results per Search: <span className="text-emerald-600 dark:text-emerald-400 font-bold">{config.maxResults}</span>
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
                  <div className="flex items-center justify-between rounded-lg border p-4 bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200/50 dark:border-emerald-800/40">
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
                      className="flex-1 gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/20 transition-all hover:shadow-xl hover:shadow-emerald-600/30"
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
                      className="flex-1 gap-2 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      size="lg"
                    >
                      <Sparkles className="h-4 w-4" />
                      Load Demo Data
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Progress Section */}
              {(jobStatus === 'starting' || jobStatus === 'running' || jobStatus === 'polling') && (
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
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
                      <Badge variant="outline" className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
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
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm bg-emerald-50/30 dark:bg-emerald-950/20">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                      <div className="flex-1">
                        <p className="font-medium text-sm">{statusMessage}</p>
                        <p className="text-xs text-muted-foreground">
                          {stats.total} total places • {stats.withRatings} with ratings • {stats.withWebsites} with websites
                        </p>
                      </div>
                      <Button onClick={() => setActiveTab('results')} variant="outline" size="sm" className="gap-1.5 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
                        View Results
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Error status */}
              {jobStatus === 'error' && (
                <Card className="border-red-200 dark:border-red-800/40 shadow-sm bg-red-50/30 dark:bg-red-950/20">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <XCircle className="h-8 w-8 text-red-600" />
                      <div className="flex-1">
                        <p className="font-medium text-sm text-red-800 dark:text-red-300">{statusMessage}</p>
                        <p className="text-xs text-red-600 dark:text-red-400">Please check your API token and try again</p>
                      </div>
                      <Button onClick={resetAll} variant="outline" size="sm" className="gap-1.5 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400">
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Info Cards */}
              {jobStatus === 'idle' && (
                <StaggerContainer className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { icon: Search, color: 'emerald', title: '1. Configure', desc: 'Set your Apify token, search terms, and location' },
                    { icon: MapPin, color: 'teal', title: '2. Scrape', desc: 'Apify scrapes Google Maps for mosque data' },
                    { icon: FileDown, color: 'green', title: '3. Export', desc: 'Convert & download GeoDirectory CSV, KML, GeoJSON' },
                  ].map((step, i) => (
                    <FadeInUp key={i} delay={i * 0.12}>
                      <Card className="border-emerald-200/40 dark:border-emerald-800/30 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group cursor-default">
                        <CardContent className="pt-6 text-center">
                          <div className={`mx-auto mb-3 p-3 bg-${step.color}-100 dark:bg-${step.color}-900/30 rounded-xl w-fit transition-transform group-hover:scale-110`}>
                            <step.icon className={`h-6 w-6 text-${step.color}-700 dark:text-${step.color}-400`} />
                          </div>
                          <h3 className="font-semibold text-sm">{step.title}</h3>
                          <p className="text-xs text-muted-foreground mt-1">{step.desc}</p>
                        </CardContent>
                      </Card>
                    </FadeInUp>
                  ))}
                </StaggerContainer>
              )}
            </TabsContent>

            {/* ============ RESULTS TAB ============ */}
            <TabsContent value="results" className="space-y-6">
              {jobStatus === 'running' && results.length === 0 ? (
                <FadeIn>
                  <LoadingSkeleton />
                </FadeIn>
              ) : (
              <>
              {/* Stats Bar */}
              <FadeIn>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                  { label: 'Total Places', value: stats.total, color: 'emerald' },
                  { label: 'With Ratings', value: stats.withRatings, color: 'emerald' },
                  { label: 'Avg Rating', value: stats.averageRating, color: 'emerald' },
                  { label: 'Websites', value: stats.withWebsites, color: 'emerald' },
                  { label: 'Phones', value: stats.withPhones, color: 'emerald' },
                  { label: 'Perm. Closed', value: stats.permanentlyClosed, color: 'red' },
                  { label: 'Temp. Closed', value: stats.temporarilyClosed, color: 'amber' },
                ].map((stat, i) => (
                  <Card key={i} className={`border-${stat.color}-200/40 dark:border-${stat.color}-800/30 shadow-sm hover:shadow-md transition-shadow`}>
                    <CardContent className="p-3 text-center">
                      <p className={`text-2xl font-bold text-${stat.color}-700 dark:text-${stat.color}-400`}>{stat.value}</p>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              </FadeIn>
              {/* Region Filter Bar */}
              {regionData.length > 1 && (
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
                  <CardContent className="py-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-xs font-medium text-muted-foreground shrink-0">Region:</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Button
                          variant={selectedRegion === 'all' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSelectedRegion('all')}
                          className={`h-7 text-xs px-3 ${selectedRegion === 'all' ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-emerald-200 dark:border-emerald-800'}`}
                        >
                          All ({results.length})
                        </Button>
                        {regionData.map((region) => (
                          <Button
                            key={region.name}
                            variant={selectedRegion === region.name ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setSelectedRegion(region.name)}
                            className={`h-7 text-xs px-3 ${selectedRegion === region.name ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-emerald-200 dark:border-emerald-800'}`}
                          >
                            {region.name} ({region.count})
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Region Stats */}
              {regionData.length > 1 && (
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <CardTitle className="text-sm">Regional Distribution</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {regionData.map((region) => {
                        const maxCount = regionData[0]?.count || 1;
                        const widthPercent = (region.count / maxCount) * 100;
                        return (
                          <div key={region.name} className="flex items-center gap-3">
                            <span className="text-xs font-medium w-36 truncate">{region.name}</span>
                            <div className="flex-1 h-6 bg-emerald-50 dark:bg-emerald-950/30 rounded-md overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-md transition-all duration-500 flex items-center justify-end pr-2"
                                style={{ width: `${widthPercent}%` }}
                              >
                                <span className="text-[10px] font-bold text-white">{region.count}</span>
                              </div>
                            </div>
                            {region.avgRating > 0 && (
                              <div className="flex items-center gap-1 shrink-0">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                <span className="text-xs text-muted-foreground">{region.avgRating}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Action Bar */}
              <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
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
                      {/* View Mode Toggle */}
                      <div className="flex items-center border rounded-md overflow-hidden">
                        <Button
                          variant={viewMode === 'table' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setViewMode('table')}
                          className={`h-8 w-8 p-0 rounded-none ${viewMode === 'table' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                        >
                          <List className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant={viewMode === 'grid' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setViewMode('grid')}
                          className={`h-8 w-8 p-0 rounded-none ${viewMode === 'grid' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                        >
                          <LayoutGrid className="h-3.5 w-3.5" />
                        </Button>
                      </div>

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
                        className="gap-1.5 text-xs border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      >
                        <FileDown className="h-3 w-3" />
                        Generate CSV
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setComparisonOpen(true)}
                        disabled={results.length < 2}
                        className="gap-1.5 text-xs border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/30"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        Compare
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setBulkEditOpen(true)}
                        disabled={selectedIndices.size < 2}
                        className="gap-1.5 text-xs border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                      >
                        <Users className="h-3 w-3" />
                        Bulk Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowValidation(!showValidation)}
                        className={`gap-1.5 text-xs ${showValidation ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700' : 'border-gray-200 dark:border-gray-700'} hover:bg-emerald-50 dark:hover:bg-emerald-950/30`}
                      >
                        <Shield className="h-3 w-3" />
                        {showValidation ? 'Hide Validation' : 'Validate'}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Data Validation Panel */}
              {showValidation && (
                <FadeIn>
                  <Card className="border-amber-200/60 dark:border-amber-800/40 shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <CardTitle className="text-sm">Data Quality Validation</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[
                          {
                            label: 'Coordinates',
                            icon: MapPinned,
                            valid: results.filter(r => validateCoordinates(r) === 'valid').length,
                            warn: results.filter(r => validateCoordinates(r) === 'warning').length,
                            err: results.filter(r => validateCoordinates(r) === 'error').length,
                          },
                          {
                            label: 'Phone Numbers',
                            icon: Phone,
                            valid: results.filter(r => validatePhone(r) === 'valid').length,
                            warn: results.filter(r => validatePhone(r) === 'warning').length,
                            err: results.filter(r => validatePhone(r) === 'error').length,
                          },
                          {
                            label: 'Websites',
                            icon: Globe,
                            valid: results.filter(r => validateWebsite(r) === 'valid').length,
                            warn: results.filter(r => validateWebsite(r) === 'warning').length,
                            err: results.filter(r => validateWebsite(r) === 'error').length,
                          },
                        ].map((metric, i) => (
                          <div key={i} className="space-y-2 p-3 rounded-lg border bg-white dark:bg-gray-900">
                            <div className="flex items-center gap-2">
                              <metric.icon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                              <span className="font-medium text-sm">{metric.label}</span>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <CheckCircle className="h-3 w-3 text-emerald-500" />
                                <span className="text-xs text-emerald-700 dark:text-emerald-400">{metric.valid} valid</span>
                              </div>
                              {metric.warn > 0 && (
                                <div className="flex items-center gap-2">
                                  <AlertCircle className="h-3 w-3 text-amber-500" />
                                  <span className="text-xs text-amber-700 dark:text-amber-400">{metric.warn} warning{metric.warn > 1 ? 's' : ''}</span>
                                </div>
                              )}
                              {metric.err > 0 && (
                                <div className="flex items-center gap-2">
                                  <XCircle className="h-3 w-3 text-red-500" />
                                  <span className="text-xs text-red-700 dark:text-red-400">{metric.err} error{metric.err > 1 ? 's' : ''}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </FadeIn>
              )}

              {/* Results - Table View */}
              {viewMode === 'table' && (
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20">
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
                                  className={`hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-colors cursor-pointer ${isSelected ? 'bg-emerald-50/50 dark:bg-emerald-950/30' : ''}`}
                                  onClick={() => openDetail(place)}
                                >
                                  <TableCell onClick={(e) => e.stopPropagation()}>
                                    <Checkbox
                                      checked={isSelected}
                                      onCheckedChange={() => toggleSelect(originalIndex)}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <div className="p-1 bg-emerald-100 dark:bg-emerald-900/40 rounded-md">
                                        <MosqueIcon className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        {editingCell?.index === originalIndex && editingCell?.field === 'title' ? (
                                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                            <Input
                                              value={editingValue}
                                              onChange={(e) => setEditingValue(e.target.value)}
                                              className="h-7 text-sm"
                                              autoFocus
                                              onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
                                            />
                                            <Button size="sm" variant="ghost" onClick={saveEdit} className="h-7 w-7 p-0"><Save className="h-3.5 w-3.5 text-emerald-600" /></Button>
                                            <Button size="sm" variant="ghost" onClick={cancelEdit} className="h-7 w-7 p-0"><CancelIcon className="h-3.5 w-3.5 text-red-500" /></Button>
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-1 group/title">
                                            <p className="font-medium text-sm">{place.title}</p>
                                            <button onClick={(e) => { e.stopPropagation(); startEditing(originalIndex, 'title', place.title || ''); }} className="opacity-0 group-hover/title:opacity-100 transition-opacity">
                                              <Pencil className="h-3 w-3 text-muted-foreground hover:text-emerald-600" />
                                            </button>
                                          </div>
                                        )}
                                        {place.categoryName && (
                                          <p className="text-xs text-muted-foreground">{place.categoryName}</p>
                                        )}
                                      </div>
                                    </div>
                                  </TableCell>
                                  <TableCell className="hidden md:table-cell">
                                    {editingCell?.index === originalIndex && editingCell?.field === 'address' ? (
                                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                        <Input value={editingValue} onChange={(e) => setEditingValue(e.target.value)} className="h-7 text-xs w-40" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }} />
                                        <Button size="sm" variant="ghost" onClick={saveEdit} className="h-7 w-7 p-0"><Save className="h-3 w-3 text-emerald-600" /></Button>
                                        <Button size="sm" variant="ghost" onClick={cancelEdit} className="h-7 w-7 p-0"><CancelIcon className="h-3 w-3 text-red-500" /></Button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1 group/address">
                                        <p className="text-xs text-muted-foreground max-w-[200px] truncate" title={place.address || ''}>
                                          {place.address || '—'}
                                        </p>
                                        <button onClick={(e) => { e.stopPropagation(); startEditing(originalIndex, 'address', place.address || ''); }} className="opacity-0 group-hover/address:opacity-100 transition-opacity shrink-0">
                                          <Pencil className="h-3 w-3 text-muted-foreground hover:text-emerald-600" />
                                        </button>
                                      </div>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-1">
                                      <MapPin className="h-3 w-3 text-emerald-500" />
                                      {editingCell?.index === originalIndex && editingCell?.field === 'city' ? (
                                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                          <Input value={editingValue} onChange={(e) => setEditingValue(e.target.value)} className="h-7 text-sm w-24" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }} />
                                          <Button size="sm" variant="ghost" onClick={saveEdit} className="h-7 w-7 p-0"><Save className="h-3 w-3 text-emerald-600" /></Button>
                                          <Button size="sm" variant="ghost" onClick={cancelEdit} className="h-7 w-7 p-0"><CancelIcon className="h-3 w-3 text-red-500" /></Button>
                                        </div>
                                      ) : (
                                        <div className="flex items-center gap-1 group/city">
                                          <span className="text-sm">{place.city || '—'}</span>
                                          <button onClick={(e) => { e.stopPropagation(); startEditing(originalIndex, 'city', place.city || ''); }} className="opacity-0 group-hover/city:opacity-100 transition-opacity">
                                            <Pencil className="h-3 w-3 text-muted-foreground hover:text-emerald-600" />
                                          </button>
                                        </div>
                                      )}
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
                                    {editingCell?.index === originalIndex && editingCell?.field === 'phones' ? (
                                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                        <Input value={editingValue} onChange={(e) => setEditingValue(e.target.value)} className="h-7 text-xs w-28" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }} />
                                        <Button size="sm" variant="ghost" onClick={saveEdit} className="h-7 w-7 p-0"><Save className="h-3 w-3 text-emerald-600" /></Button>
                                        <Button size="sm" variant="ghost" onClick={cancelEdit} className="h-7 w-7 p-0"><CancelIcon className="h-3 w-3 text-red-500" /></Button>
                                      </div>
                                    ) : place.phones && place.phones.length > 0 ? (
                                      <div className="flex items-center gap-1 group/phone">
                                        <Phone className="h-3 w-3 text-emerald-500" />
                                        <span className="text-xs">{place.phones[0]}</span>
                                        {showValidation && (
                                          validatePhone(place) === 'valid' ? <CheckCircle className="h-3 w-3 text-emerald-500" /> :
                                          <AlertCircle className="h-3 w-3 text-amber-500" />
                                        )}
                                        <button onClick={(e) => { e.stopPropagation(); startEditing(originalIndex, 'phones', place.phones?.[0] || ''); }} className="opacity-0 group-hover/phone:opacity-100 transition-opacity">
                                          <Pencil className="h-3 w-3 text-muted-foreground hover:text-emerald-600" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1 group/phone">
                                        <span className="text-xs text-muted-foreground">—</span>
                                        {showValidation && <AlertCircle className="h-3 w-3 text-amber-500" />}
                                        <button onClick={(e) => { e.stopPropagation(); startEditing(originalIndex, 'phones', ''); }} className="opacity-0 group-hover/phone:opacity-100 transition-opacity">
                                          <Pencil className="h-3 w-3 text-muted-foreground hover:text-emerald-600" />
                                        </button>
                                      </div>
                                    )}
                                  </TableCell>
                                  <TableCell className="hidden lg:table-cell">
                                    {editingCell?.index === originalIndex && editingCell?.field === 'website' ? (
                                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                        <Input value={editingValue} onChange={(e) => setEditingValue(e.target.value)} className="h-7 text-xs w-28" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }} />
                                        <Button size="sm" variant="ghost" onClick={saveEdit} className="h-7 w-7 p-0"><Save className="h-3 w-3 text-emerald-600" /></Button>
                                        <Button size="sm" variant="ghost" onClick={cancelEdit} className="h-7 w-7 p-0"><CancelIcon className="h-3 w-3 text-red-500" /></Button>
                                      </div>
                                    ) : place.website ? (
                                      <div className="flex items-center gap-1 group/web">
                                        <a
                                          href={place.website}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <Globe className="h-3 w-3" />
                                          <span className="truncate max-w-[80px]">Visit</span>
                                        </a>
                                        {showValidation && (
                                          validateWebsite(place) === 'valid' ? <CheckCircle className="h-3 w-3 text-emerald-500" /> :
                                          <XCircle className="h-3 w-3 text-red-500" />
                                        )}
                                        <button onClick={(e) => { e.stopPropagation(); startEditing(originalIndex, 'website', place.website || ''); }} className="opacity-0 group-hover/web:opacity-100 transition-opacity">
                                          <Pencil className="h-3 w-3 text-muted-foreground hover:text-emerald-600" />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1 group/web">
                                        <span className="text-xs text-muted-foreground">—</span>
                                        {showValidation && <AlertCircle className="h-3 w-3 text-amber-500" />}
                                        <button onClick={(e) => { e.stopPropagation(); startEditing(originalIndex, 'website', ''); }} className="opacity-0 group-hover/web:opacity-100 transition-opacity">
                                          <Pencil className="h-3 w-3 text-muted-foreground hover:text-emerald-600" />
                                        </button>
                                      </div>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    {place.permanentlyClosed ? (
                                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Closed</Badge>
                                    ) : place.temporarilyClosed ? (
                                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30">Temp Closed</Badge>
                                    ) : (
                                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30">Open</Badge>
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
                      <div className="p-3 border-t bg-emerald-50/30 dark:bg-emerald-950/20 text-center">
                        <p className="text-xs text-muted-foreground">
                          Showing {displayResults.length} of {results.length} results
                          {searchFilter && ` (filtered by "${searchFilter}")`}
                          {selectedRegion !== 'all' && ` in ${selectedRegion}`}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Results - Grid View */}
              {viewMode === 'grid' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {displayResults.map((place) => {
                    const originalIndex = results.indexOf(place);
                    const isSelected = selectedIndices.has(originalIndex);
                    return (
                      <Card
                        key={place.placeId}
                        className={`border-emerald-200/60 dark:border-emerald-800/40 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 cursor-pointer ${isSelected ? 'ring-2 ring-emerald-500/50 bg-emerald-50/30 dark:bg-emerald-950/20' : ''}`}
                        onClick={() => openDetail(place)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="p-1.5 bg-emerald-100 dark:bg-emerald-900/40 rounded-lg shrink-0">
                              <MosqueIcon className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-medium text-sm leading-tight">{place.title}</p>
                                {place.permanentlyClosed ? (
                                  <Badge variant="destructive" className="text-[10px] px-1.5 py-0 shrink-0">Closed</Badge>
                                ) : place.temporarilyClosed ? (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-300 text-amber-700 bg-amber-50 shrink-0">Temp</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-300 text-emerald-700 bg-emerald-50 shrink-0">Open</Badge>
                                )}
                              </div>
                              {place.address && (
                                <p className="text-xs text-muted-foreground mt-1 truncate">{place.address}</p>
                              )}
                              <div className="flex items-center gap-3 mt-2">
                                {place.totalScore !== null && (
                                  <div className="flex items-center gap-1">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                    <span className="text-xs font-medium">{place.totalScore}</span>
                                    {place.reviewsCount !== null && (
                                      <span className="text-[10px] text-muted-foreground">({place.reviewsCount})</span>
                                    )}
                                  </div>
                                )}
                                {place.city && (
                                  <div className="flex items-center gap-1">
                                    <MapPin className="h-3 w-3 text-emerald-500" />
                                    <span className="text-xs">{place.city}</span>
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                {place.phones && place.phones.length > 0 && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Phone className="h-3 w-3" />
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent>{place.phones[0]}</TooltipContent>
                                  </Tooltip>
                                )}
                                {place.website && (
                                  <a
                                    href={place.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-xs text-emerald-600 hover:underline"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <Globe className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
              </>
              )}
            </TabsContent>

            {/* ============ DASHBOARD TAB ============ */}
            <TabsContent value="dashboard" className="space-y-6">
              <FadeIn>
                <StatisticsDashboard
                  places={results}
                  regionData={regionData}
                  stats={stats}
                  onMosqueClick={(place) => openDetail(place)}
                />
              </FadeIn>

              {/* Quick Actions on Dashboard */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer group" onClick={() => setComparisonOpen(true)}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/50 rounded-xl group-hover:bg-emerald-200 dark:group-hover:bg-emerald-800/60 transition-colors">
                      <ArrowLeftRight className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Compare Mosques</p>
                      <p className="text-xs text-muted-foreground">Side-by-side comparison</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer group" onClick={() => setActiveTab('map')}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2.5 bg-teal-100 dark:bg-teal-900/50 rounded-xl group-hover:bg-teal-200 dark:group-hover:bg-teal-800/60 transition-colors">
                      <MapIcon className="h-5 w-5 text-teal-700 dark:text-teal-400" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">View Map</p>
                      <p className="text-xs text-muted-foreground">Interactive location map</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer group" onClick={generateCsv}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-100 dark:bg-emerald-900/50 rounded-xl group-hover:bg-emerald-200 dark:group-hover:bg-emerald-800/60 transition-colors">
                      <FileDown className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Export Data</p>
                      <p className="text-xs text-muted-foreground">CSV, KML, GeoJSON, vCard</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer group" onClick={printReport}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2.5 bg-teal-100 dark:bg-teal-900/50 rounded-xl group-hover:bg-teal-200 dark:group-hover:bg-teal-800/60 transition-colors">
                      <Printer className="h-5 w-5 text-teal-700 dark:text-teal-400" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Print Report</p>
                      <p className="text-xs text-muted-foreground">Formatted printable report</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ============ MAP TAB ============ */}
            <TabsContent value="map" className="space-y-6">
              <MosqueMap places={displayResults} />

              {/* Quick Location List */}
              <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <CardTitle className="text-sm">Location Overview</CardTitle>
                    <Badge variant="outline" className="text-xs border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
                      {displayResults.length} locations
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                    {displayResults.map((place) => (
                      <div
                        key={place.placeId}
                        className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                        onClick={() => openDetail(place)}
                      >
                        <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">{place.title}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {place.location?.lat.toFixed(4)}, {place.location?.lng.toFixed(4)}
                            {place.city && ` • ${place.city}`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ============ CSV/EXPORT TAB ============ */}
            <TabsContent value="csv" className="space-y-6">
              {/* Export Info */}
              <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <FileDown className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <CardTitle className="text-lg">GeoDirectory CSV Export</CardTitle>
                      <CardDescription>WordPress GeoDirectory plugin import format</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge variant="outline" className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30">
                      {csvRowCount || results.length} Rows
                    </Badge>
                    <Badge variant="outline" className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30">
                      16 Columns
                    </Badge>
                    <Badge variant="outline" className="border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30">
                      UTF-8
                    </Badge>
                  </div>

                  {/* Column Mapping */}
                  <div className="rounded-lg border bg-white dark:bg-gray-900 p-4">
                    <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                      <Info className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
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
                          <code className="px-1.5 py-0.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded font-mono">{col}</code>
                          <span className="text-muted-foreground">←</span>
                          <span className="text-muted-foreground">{mapping}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Download Buttons - Primary */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button onClick={downloadCsv} disabled={!csvPreview} className="flex-1 gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/20" size="lg">
                      <Download className="h-4 w-4" />
                      Download GeoDirectory CSV
                    </Button>
                    <Button onClick={generateCsv} variant="outline" className="flex-1 gap-2" size="lg">
                      <RefreshCw className="h-4 w-4" />
                      {csvPreview ? 'Regenerate CSV' : 'Generate CSV'}
                    </Button>
                  </div>

                  <Separator />

                  {/* Additional Export Formats */}
                  <div>
                    <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                      <Globe2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      Additional Export Formats
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <Button
                        onClick={downloadKml}
                        variant="outline"
                        className="gap-2 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      >
                        <FileSpreadsheet className="h-4 w-4" />
                        KML
                      </Button>
                      <Button
                        onClick={downloadGeoJson}
                        variant="outline"
                        className="gap-2 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      >
                        <Globe2 className="h-4 w-4" />
                        GeoJSON
                      </Button>
                      <Button
                        onClick={downloadJson}
                        variant="outline"
                        className="gap-2 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      >
                        <FileJson className="h-4 w-4" />
                        JSON
                      </Button>
                      <Button
                        onClick={downloadVCard}
                        variant="outline"
                        className="gap-2 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/30"
                      >
                        <Contact className="h-4 w-4" />
                        vCard
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      KML for Google Earth • GeoJSON for GIS tools • JSON for developers • vCard for contacts
                    </p>
                  </div>

                  <Separator />

                  {/* Print & Import Actions */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button
                      onClick={printReport}
                      variant="outline"
                      className="gap-2 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      size="lg"
                    >
                      <Printer className="h-4 w-4" />
                      Print Report
                    </Button>
                    <Button
                      onClick={() => setShowImport(!showImport)}
                      variant="outline"
                      className={`gap-2 ${showImport ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700' : 'border-amber-200 dark:border-amber-800'} text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30`}
                      size="lg"
                    >
                      <Upload className="h-4 w-4" />
                      {showImport ? 'Hide Import' : 'Import & Merge CSV'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* CSV Import/Merge Section */}
              {showImport && (
                <FadeIn>
                  <CsvImportMerge
                    existingData={results}
                    onMerge={(mergedData) => {
                      setResults(mergedData);
                      setSelectedIndices(new Set(mergedData.map((_, i) => i)));
                      setCsvPreview('');
                      setCsvRowCount(0);
                      setShowImport(false);
                      toast({ title: 'Data Merged', description: `${mergedData.length} total entries after merge` });
                    }}
                  />
                </FadeIn>
              )}

              {/* CSV Preview */}
              {csvPreview && (
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-sm">CSV Preview</CardTitle>
                        <CardDescription>First 10 rows of the generated CSV</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(csvPreview, 'CSV Data')}
                        className="gap-1.5 text-xs border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                      >
                        {copiedField === 'CSV Data' ? (
                          <><ClipboardCheck className="h-3.5 w-3.5" /> Copied!</>
                        ) : (
                          <><Copy className="h-3.5 w-3.5" /> Copy All</>
                        )}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-96 w-full rounded-lg border bg-gray-50 dark:bg-gray-950">
                      <pre className="p-4 text-xs font-mono text-gray-700 dark:text-gray-300 whitespace-pre overflow-x-auto">
                        {csvPreview.split('\n').slice(0, 11).join('\n')}
                        {csvPreview.split('\n').length > 11 && '\n... (truncated)'}
                      </pre>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}

              {/* No CSV Generated Yet Message */}
              {!csvPreview && results.length > 0 && (
                <Card className="border-emerald-200/60 dark:border-emerald-800/40 shadow-sm bg-emerald-50/30 dark:bg-emerald-950/20">
                  <CardContent className="pt-6 text-center">
                    <FileDown className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                    <p className="font-medium text-sm">No CSV generated yet</p>
                    <p className="text-xs text-muted-foreground mb-3">Click "Generate CSV" to create your GeoDirectory import file</p>
                    <Button onClick={generateCsv} className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white">
                      <FileDown className="h-4 w-4" />
                      Generate CSV
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </main>

        {/* ============ DETAIL DIALOG ============ */}
        <MosqueDetailDialog
          place={detailPlace}
          open={detailOpen}
          onOpenChange={setDetailOpen}
          onGenerateCsv={(place) => {
            const { csv, rowCount } = convertToGeoDirectoryCSV([place]);
            setCsvPreview(csv);
            setCsvRowCount(rowCount);
            setDetailOpen(false);
            setActiveTab('csv');
            toast({ title: 'CSV Generated', description: `1 row for ${place.title}` });
          }}
        />

        {/* ============ COMPARISON DIALOG ============ */}
        <MosqueComparison
          places={results}
          open={comparisonOpen}
          onOpenChange={setComparisonOpen}
        />

        {/* ============ BULK EDIT DIALOG ============ */}
        <BulkEditDialog
          open={bulkEditOpen}
          onOpenChange={setBulkEditOpen}
          selectedCount={selectedIndices.size}
          onApply={handleBulkEdit}
        />

        {/* ============ FOOTER ============ */}
        <footer className="border-t bg-white/80 dark:bg-gray-900/80 backdrop-blur-md mt-auto relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="p-1 bg-emerald-100 dark:bg-emerald-900/40 rounded-md">
                  <MosqueIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <span className="font-medium">Google Maps to GeoDirectory WP</span>
                <span className="text-muted-foreground/40">•</span>
                <span>Google Maps → GeoDirectory CSV</span>
                {results.length > 0 && (
                  <>
                    <span className="text-muted-foreground/40">•</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400">
                      {results.length} mosques loaded
                    </Badge>
                  </>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <a
                  href="https://apify.com/compass/crawler-google-places"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1"
                >
                  <ExternalLink className="h-3 w-3" />
                  Apify Scraper
                </a>
                <a
                  href="https://wpgeodirectory.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1"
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
    </TooltipProvider>
  );
}
