'use client';

import { useState, useCallback, useRef } from 'react';
import {
  Upload, FileUp, ArrowRightLeft, Check, X, AlertTriangle,
  Merge, Plus, Minus,
} from 'lucide-react';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import type { ApifyPlaceResult } from '@/lib/types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CsvImportMergeProps {
  existingData: ApifyPlaceResult[];
  onMerge: (mergedData: ApifyPlaceResult[]) => void;
}

type RowStatus = 'new' | 'duplicate' | 'updated';

interface ImportedRow {
  data: ApifyPlaceResult;
  status: RowStatus;
  included: boolean;
  matchIndex: number | null; // index in existingData when duplicate/updated
}

interface ParseError {
  row: number;
  message: string;
}

// ---------------------------------------------------------------------------
// CSV Parsing Helpers
// ---------------------------------------------------------------------------

/**
 * Minimal RFC-4180 compliant CSV parser.
 * Handles quoted fields, embedded commas, and escaped double-quotes.
 */
function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let i = 0;

  // Normalise line endings
  const src = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  while (i < src.length) {
    const ch = src[i];

    if (inQuotes) {
      if (ch === '"') {
        // Escaped quote?
        if (i + 1 < src.length && src[i + 1] === '"') {
          currentField += '"';
          i += 2;
          continue;
        }
        // End of quoted field
        inQuotes = false;
        i++;
        continue;
      }
      currentField += ch;
      i++;
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
        i++;
      } else if (ch === '\n') {
        currentRow.push(currentField);
        currentField = '';
        if (currentRow.length > 0 && !(currentRow.length === 1 && currentRow[0] === '')) {
          rows.push(currentRow);
        }
        currentRow = [];
        i++;
      } else {
        currentField += ch;
        i++;
      }
    }
  }

  // Flush remaining field / row
  currentRow.push(currentField);
  if (currentRow.length > 0 && !(currentRow.length === 1 && currentRow[0] === '')) {
    rows.push(currentRow);
  }

  return rows;
}

/**
 * Build a column-index map from the header row (case-insensitive).
 */
function buildColumnIndex(headers: string[]): Map<string, number> {
  const map = new Map<string, number>();
  headers.forEach((h, i) => {
    const key = h.trim().toLowerCase();
    if (key) map.set(key, i);
  });
  return map;
}

/**
 * Read a value from a row by column name.
 */
function col(row: string[], indexMap: Map<string, number>, name: string): string {
  const idx = indexMap.get(name.toLowerCase());
  if (idx === undefined || idx >= row.length) return '';
  return (row[idx] ?? '').trim();
}

/**
 * Convert a parsed CSV row into an ApifyPlaceResult.
 */
function csvRowToApifyPlace(row: string[], indexMap: Map<string, number>, index: number): ApifyPlaceResult {
  const latStr = col(row, indexMap, 'post_latitude');
  const lngStr = col(row, indexMap, 'post_longitude');
  const lat = parseFloat(latStr);
  const lng = parseFloat(lngStr);

  const phone = col(row, indexMap, 'post_phone');
  const tagsStr = col(row, indexMap, 'post_tags');

  return {
    title: col(row, indexMap, 'post_title') || `Imported Row ${index + 1}`,
    placeId: `imported-${index}`,
    address: col(row, indexMap, 'post_address') || null,
    location: {
      lat: Number.isFinite(lat) ? lat : 0,
      lng: Number.isFinite(lng) ? lng : 0,
    },
    categories: tagsStr
      ? tagsStr.split(',').map((t) => t.trim()).filter(Boolean)
      : [],
    categoryName: col(row, indexMap, 'post_category') || null,
    totalScore: null,
    reviewsCount: null,
    url: '',
    price: null,
    imageUrl: null,
    street: null,
    city: col(row, indexMap, 'post_city') || null,
    countryCode: null,
    postalCode: col(row, indexMap, 'post_zip') || null,
    state: col(row, indexMap, 'post_region') || null,
    neighborhood: null,
    website: col(row, indexMap, 'post_website') || null,
    phones: phone ? [phone] : [],
    emails: [],
    permanentlyClosed: false,
    temporarilyClosed: false,
    openingHours: [],
    scrapedAt: new Date().toISOString(),
  };
}

/**
 * Determine the status of an imported row relative to existing data.
 * - "new"       : no name match
 * - "duplicate" : name matches AND details are identical
 * - "updated"   : name matches BUT details differ
 */
function determineStatus(
  imported: ApifyPlaceResult,
  existing: ApifyPlaceResult[],
): { status: RowStatus; matchIndex: number | null } {
  const normalisedTitle = imported.title.trim().toLowerCase();

  for (let i = 0; i < existing.length; i++) {
    const existingTitle = existing[i].title.trim().toLowerCase();
    if (existingTitle === normalisedTitle) {
      // Name matches – check if details differ
      const sameCity = (imported.city ?? '') === (existing[i].city ?? '');
      const sameAddress = (imported.address ?? '') === (existing[i].address ?? '');
      const samePhone =
        (imported.phones[0] ?? '') === (existing[i].phones[0] ?? '');
      const sameWebsite = (imported.website ?? '') === (existing[i].website ?? '');

      if (sameCity && sameAddress && samePhone && sameWebsite) {
        return { status: 'duplicate', matchIndex: i };
      }
      return { status: 'updated', matchIndex: i };
    }
  }

  return { status: 'new', matchIndex: null };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CsvImportMerge({ existingData, onMerge }: CsvImportMergeProps) {
  // State
  const [importedRows, setImportedRows] = useState<ImportedRow[]>([]);
  const [parseErrors, setParseErrors] = useState<ParseError[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [view, setView] = useState<'upload' | 'merge'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // -------------------------------------------------------------------------
  // File handling
  // -------------------------------------------------------------------------

  const processFile = useCallback(
    async (file: File) => {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        setParseErrors([{ row: 0, message: 'Only .csv files are accepted.' }]);
        return;
      }

      setIsParsing(true);
      setParseErrors([]);

      try {
        const text = await file.text();
        const rows = parseCsvText(text);

        if (rows.length < 2) {
          setParseErrors([{ row: 0, message: 'CSV file is empty or has no data rows.' }]);
          setIsParsing(false);
          return;
        }

        const headers = rows[0];
        const indexMap = buildColumnIndex(headers);

        // Verify that at least the post_title column exists
        if (!indexMap.has('post_title')) {
          setParseErrors([
            {
              row: 0,
              message:
                'Missing required column "post_title". Make sure this is a GeoDirectory CSV export.',
            },
          ]);
          setIsParsing(false);
          return;
        }

        const dataRows = rows.slice(1);
        const parsed: ImportedRow[] = [];
        const errors: ParseError[] = [];

        dataRows.forEach((row, idx) => {
          try {
            const data = csvRowToApifyPlace(row, indexMap, idx);
            const { status, matchIndex } = determineStatus(data, existingData);
            parsed.push({
              data,
              status,
              included: status !== 'duplicate', // New & updated checked by default
              matchIndex,
            });
          } catch {
            errors.push({
              row: idx + 2, // +2 for header + 1-based
              message: `Failed to parse row ${idx + 2}.`,
            });
          }
        });

        setImportedRows(parsed);
        setParseErrors(errors);
        setFileName(file.name);
        setView('merge');
      } catch {
        setParseErrors([{ row: 0, message: 'Failed to read the file. It may be corrupted.' }]);
      } finally {
        setIsParsing(false);
      }
    },
    [existingData],
  );

  // Drag-and-drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        void processFile(files[0]);
      }
    },
    [processFile],
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        void processFile(files[0]);
      }
      // Reset so the same file can be re-selected
      e.target.value = '';
    },
    [processFile],
  );

  // -------------------------------------------------------------------------
  // Merge logic
  // -------------------------------------------------------------------------

  const toggleRowIncluded = (index: number) => {
    setImportedRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, included: !r.included } : r)),
    );
  };

  const selectAll = () => {
    setImportedRows((prev) => prev.map((r) => ({ ...r, included: true })));
  };

  const deselectAll = () => {
    setImportedRows((prev) => prev.map((r) => ({ ...r, included: false })));
  };

  const handleMerge = () => {
    const selected = importedRows.filter((r) => r.included);

    // Start with existing data; overwrite "updated" rows, append "new" rows
    const merged: ApifyPlaceResult[] = [...existingData];

    for (const row of selected) {
      if (row.status === 'updated' && row.matchIndex !== null) {
        // Replace the existing entry with the imported (updated) version
        merged[row.matchIndex] = row.data;
      } else if (row.status === 'new') {
        merged.push(row.data);
      }
      // Duplicates that are somehow included are silently skipped
    }

    onMerge(merged);
    resetImport();
  };

  const handleReplaceAll = () => {
    onMerge(importedRows.map((r) => r.data));
    resetImport();
  };

  const resetImport = () => {
    setImportedRows([]);
    setParseErrors([]);
    setFileName(null);
    setView('upload');
    setIsDragOver(false);
  };

  // -------------------------------------------------------------------------
  // Derived counts
  // -------------------------------------------------------------------------

  const newCount = importedRows.filter((r) => r.status === 'new').length;
  const duplicateCount = importedRows.filter((r) => r.status === 'duplicate').length;
  const updatedCount = importedRows.filter((r) => r.status === 'updated').length;
  const selectedCount = importedRows.filter((r) => r.included).length;
  const selectedNewCount = importedRows.filter((r) => r.status === 'new' && r.included).length;
  const selectedUpdatedCount = importedRows.filter((r) => r.status === 'updated' && r.included).length;

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  const statusBadge = (status: RowStatus) => {
    switch (status) {
      case 'new':
        return (
          <Badge className="border-emerald-300 text-emerald-700 bg-emerald-50 text-[10px] px-1.5 py-0">
            <Plus className="h-3 w-3 mr-0.5" />
            New
          </Badge>
        );
      case 'duplicate':
        return (
          <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50 text-[10px] px-1.5 py-0">
            <Minus className="h-3 w-3 mr-0.5" />
            Duplicate
          </Badge>
        );
      case 'updated':
        return (
          <Badge variant="outline" className="border-sky-300 text-sky-700 bg-sky-50 text-[10px] px-1.5 py-0">
            <ArrowRightLeft className="h-3 w-3 mr-0.5" />
            Updated
          </Badge>
        );
    }
  };

  // -------------------------------------------------------------------------
  // JSX
  // -------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------------ */}
      {/* UPLOAD VIEW                                                        */}
      {/* ------------------------------------------------------------------ */}
      {view === 'upload' && (
        <Card className="border-emerald-200/60 shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-emerald-600" />
              <div>
                <CardTitle className="text-lg">Import GeoDirectory CSV</CardTitle>
                <CardDescription>
                  Upload an existing GeoDirectory CSV file and merge it with your current scraped data
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Drop zone */}
            <div
              role="button"
              tabIndex={0}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              className={`
                relative flex flex-col items-center justify-center gap-3
                rounded-xl border-2 border-dashed p-8 text-center cursor-pointer
                transition-colors duration-200
                ${
                  isDragOver
                    ? 'border-emerald-500 bg-emerald-50/70'
                    : 'border-emerald-300 bg-emerald-50/30 hover:border-emerald-400 hover:bg-emerald-50/50'
                }
              `}
            >
              <div className="rounded-full bg-emerald-100 p-3">
                <FileUp className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-emerald-800">
                  {isDragOver ? 'Drop your CSV file here' : 'Upload GeoDirectory CSV'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Drag &amp; drop or click to browse &mdash; .csv files only
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {/* Parsing indicator */}
            {isParsing && (
              <div className="flex items-center justify-center gap-2 py-4">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                <span className="text-sm text-muted-foreground">Parsing CSV file…</span>
              </div>
            )}

            {/* Parse errors */}
            {parseErrors.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-1">
                <div className="flex items-center gap-2 text-red-700 font-medium text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  Parsing Error{parseErrors.length > 1 ? 's' : ''}
                </div>
                <ScrollArea className="max-h-32">
                  <ul className="text-xs text-red-600 space-y-0.5 list-disc list-inside">
                    {parseErrors.map((err, i) => (
                      <li key={i}>
                        {err.row > 0 ? `Row ${err.row}: ` : ''}
                        {err.message}
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              </div>
            )}

            {/* Column mapping info */}
            <div className="rounded-lg border bg-white p-4">
              <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                <ArrowRightLeft className="h-4 w-4 text-emerald-600" />
                Expected Column Mapping
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  ['post_title', 'title'],
                  ['post_address', 'address'],
                  ['post_city', 'city'],
                  ['post_latitude', 'location.lat'],
                  ['post_longitude', 'location.lng'],
                  ['post_phone', 'phones[0]'],
                  ['post_website', 'website'],
                  ['post_zip', 'postalCode'],
                  ['post_region', 'state'],
                  ['post_tags', 'categories (split by comma)'],
                  ['post_category', 'categoryName'],
                ].map(([csvCol, target]) => (
                  <div key={csvCol} className="flex items-center gap-2">
                    <code className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded font-mono">
                      {csvCol}
                    </code>
                    <span className="text-muted-foreground">→</span>
                    <span className="text-muted-foreground">{target}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* MERGE VIEW                                                         */}
      {/* ------------------------------------------------------------------ */}
      {view === 'merge' && (
        <>
          {/* Summary Card */}
          <Card className="border-emerald-200/60 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Merge className="h-4 w-4 text-emerald-600" />
                  <div>
                    <CardTitle className="text-lg">Merge Preview</CardTitle>
                    <CardDescription>
                      {fileName && (
                        <>
                          Source: <span className="font-medium text-foreground">{fileName}</span>
                        </>
                      )}
                    </CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={resetImport} className="gap-1.5 text-xs">
                  <X className="h-3.5 w-3.5" />
                  Cancel Import
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 flex-wrap">
                <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">
                  <Plus className="h-3 w-3 mr-1" />
                  {newCount} New
                </Badge>
                <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50">
                  <Minus className="h-3 w-3 mr-1" />
                  {duplicateCount} Duplicate
                </Badge>
                <Badge variant="outline" className="border-sky-200 text-sky-700 bg-sky-50">
                  <ArrowRightLeft className="h-3 w-3 mr-1" />
                  {updatedCount} Updated
                </Badge>
                <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">
                  {existingData.length} Existing
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Comparison Table */}
          <Card className="border-emerald-200/60 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="text-sm">Comparison</CardTitle>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {selectedCount} of {importedRows.length} selected
                  </span>
                  <Button variant="outline" size="sm" onClick={selectAll} className="gap-1 text-xs h-7">
                    <Check className="h-3 w-3" />
                    All
                  </Button>
                  <Button variant="outline" size="sm" onClick={deselectAll} className="gap-1 text-xs h-7">
                    <X className="h-3 w-3" />
                    None
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="max-h-96">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-emerald-50/50 hover:bg-emerald-50/50">
                      <TableHead className="w-10" />
                      <TableHead>Name</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {importedRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          No rows to display.
                        </TableCell>
                      </TableRow>
                    ) : (
                      importedRows.map((row, idx) => (
                        <TableRow
                          key={row.data.placeId}
                          className={`hover:bg-emerald-50/30 transition-colors ${
                            row.included ? 'bg-emerald-50/30' : 'opacity-60'
                          }`}
                        >
                          <TableCell>
                            <Checkbox
                              checked={row.included}
                              onCheckedChange={() => toggleRowIncluded(idx)}
                            />
                          </TableCell>
                          <TableCell>
                            <p className="font-medium text-sm truncate max-w-[260px]" title={row.data.title}>
                              {row.data.title}
                            </p>
                            {row.data.address && (
                              <p className="text-xs text-muted-foreground truncate max-w-[260px]" title={row.data.address}>
                                {row.data.address}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{row.data.city || '—'}</span>
                          </TableCell>
                          <TableCell className="text-center">
                            {statusBadge(row.status)}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </ScrollArea>

              {importedRows.length > 0 && (
                <div className="p-3 border-t bg-emerald-50/30 text-center">
                  <p className="text-xs text-muted-foreground">
                    Showing {importedRows.length} imported rows
                    {parseErrors.length > 0 && (
                      <span className="text-red-500 ml-1">
                        ({parseErrors.length} row{parseErrors.length > 1 ? 's' : ''} skipped due to errors)
                      </span>
                    )}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Parse warnings (non-fatal) */}
          {parseErrors.length > 0 && view === 'merge' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-1">
              <div className="flex items-center gap-2 text-amber-700 font-medium text-sm">
                <AlertTriangle className="h-4 w-4" />
                Skipped Rows
              </div>
              <ScrollArea className="max-h-24">
                <ul className="text-xs text-amber-600 space-y-0.5 list-disc list-inside">
                  {parseErrors.map((err, i) => (
                    <li key={i}>
                      Row {err.row}: {err.message}
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>
          )}

          {/* Action Buttons */}
          <Card className="border-emerald-200/60 shadow-sm">
            <CardContent className="py-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={handleMerge}
                  disabled={selectedCount === 0}
                  className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20"
                  size="lg"
                >
                  <Merge className="h-4 w-4" />
                  Merge {selectedNewCount + selectedUpdatedCount} Entr{selectedNewCount + selectedUpdatedCount === 1 ? 'y' : 'ies'}
                </Button>
                <Button
                  onClick={handleReplaceAll}
                  variant="outline"
                  className="flex-1 gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                  size="lg"
                >
                  <Upload className="h-4 w-4" />
                  Replace All
                </Button>
                <Button
                  onClick={resetImport}
                  variant="ghost"
                  className="flex-1 gap-2"
                  size="lg"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-3 text-center">
                <strong>Merge</strong> adds new entries &amp; updates changed entries.
                <strong className="ml-1">Replace All</strong> overwrites existing data entirely.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
