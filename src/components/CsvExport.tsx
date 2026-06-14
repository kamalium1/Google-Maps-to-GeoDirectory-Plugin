'use client';

import { Download, FileDown, RefreshCw, Info } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface CsvExportProps {
  csvPreview: string;
  csvRowCount: number;
  onDownloadCsv: () => void;
  onRegenerateCsv: () => void;
}

export function CsvExport({
  csvPreview,
  csvRowCount,
  onDownloadCsv,
  onRegenerateCsv,
}: CsvExportProps) {
  return (
    <div className="space-y-6">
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
            <Button onClick={onDownloadCsv} className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20" size="lg">
              <Download className="h-4 w-4" />
              Download GeoDirectory CSV
            </Button>
            <Button onClick={onRegenerateCsv} variant="outline" className="flex-1 gap-2" size="lg">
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
    </div>
  );
}
