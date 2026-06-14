'use client';

import {
  MapPin, Search, Globe, Phone, Star, Building2,
  FileDown, FileJson, ArrowUpDown, ChevronUp, ChevronDown, Map, Check,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { MosqueIcon } from '@/components/MosqueIcon';
import { StatsCards } from '@/components/StatsCards';
import type { ApifyPlaceResult, ResultStats } from '@/lib/types';

type SortDir = 'asc' | 'desc' | null;

interface ResultsTableProps {
  results: ApifyPlaceResult[];
  displayResults: ApifyPlaceResult[];
  selectedIndices: Set<number>;
  searchFilter: string;
  setSearchFilter: (v: string) => void;
  sortColumn: string;
  sortDir: SortDir;
  handleSort: (col: string) => void;
  toggleSelectAll: () => void;
  toggleSelect: (index: number) => void;
  stats: ResultStats;
  onGenerateCsv: () => void;
  onDownloadJson: () => void;
}

function SortIndicator({ col, sortColumn, sortDir }: { col: string; sortColumn: string; sortDir: SortDir }) {
  if (sortColumn !== col) return <ArrowUpDown className="ml-1 h-3 w-3 text-muted-foreground/50" />;
  if (sortDir === 'asc') return <ChevronUp className="ml-1 h-3 w-3 text-emerald-600" />;
  if (sortDir === 'desc') return <ChevronDown className="ml-1 h-3 w-3 text-emerald-600" />;
  return <ArrowUpDown className="ml-1 h-3 w-3 text-muted-foreground/50" />;
}

export function ResultsTable({
  results,
  displayResults,
  selectedIndices,
  searchFilter,
  setSearchFilter,
  sortColumn,
  sortDir,
  handleSort,
  toggleSelectAll,
  toggleSelect,
  stats,
  onGenerateCsv,
  onDownloadJson,
}: ResultsTableProps) {

  return (
    <div className="space-y-6">
      {/* Stats Bar */}
      <StatsCards stats={stats} />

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
                onClick={onGenerateCsv}
                disabled={selectedIndices.size === 0}
                className="gap-1.5 text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                <FileDown className="h-3 w-3" />
                Generate CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onDownloadJson}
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
                    <div className="flex items-center">Name <SortIndicator col="title" sortColumn={sortColumn} sortDir={sortDir} /></div>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">Address</TableHead>
                  <TableHead className="cursor-pointer select-none" onClick={() => handleSort('city')}>
                    <div className="flex items-center">City <SortIndicator col="city" sortColumn={sortColumn} sortDir={sortDir} /></div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none text-center" onClick={() => handleSort('rating')}>
                    <div className="flex items-center justify-center">Rating <SortIndicator col="rating" sortColumn={sortColumn} sortDir={sortDir} /></div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none text-center hidden sm:table-cell" onClick={() => handleSort('reviews')}>
                    <div className="flex items-center justify-center">Reviews <SortIndicator col="reviews" sortColumn={sortColumn} sortDir={sortDir} /></div>
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">Phone</TableHead>
                  <TableHead className="hidden lg:table-cell">Website</TableHead>
                  <TableHead className="cursor-pointer select-none text-center" onClick={() => handleSort('status')}>
                    <div className="flex items-center justify-center">Status <SortIndicator col="status" sortColumn={sortColumn} sortDir={sortDir} /></div>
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
    </div>
  );
}
