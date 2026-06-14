'use client';

import { Globe, Eye, EyeOff, Play, Loader2, Database, Search, MapPin, FileDown } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import type { ScrapeConfig, JobStatus } from '@/lib/types';

interface ScraperConfigProps {
  config: ScrapeConfig;
  setConfig: React.Dispatch<React.SetStateAction<ScrapeConfig>>;
  showApiToken: boolean;
  setShowApiToken: React.Dispatch<React.SetStateAction<boolean>>;
  jobStatus: JobStatus;
  onStartScraping: () => void;
  onLoadDemoData: () => void;
}

export function ScraperConfig({
  config,
  setConfig,
  showApiToken,
  setShowApiToken,
  jobStatus,
  onStartScraping,
  onLoadDemoData,
}: ScraperConfigProps) {
  const isRunning = jobStatus === 'running' || jobStatus === 'starting' || jobStatus === 'polling';

  return (
    <div className="space-y-6">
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
              <a
                href="https://console.apify.com/settings/integrations"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-600 hover:underline"
              >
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
              onClick={onStartScraping}
              disabled={isRunning}
              className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20"
              size="lg"
            >
              {isRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Start Scraping
            </Button>
            <Button
              onClick={onLoadDemoData}
              variant="outline"
              disabled={isRunning}
              className="flex-1 gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              size="lg"
            >
              <Database className="h-4 w-4" />
              Load Demo Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Info Cards (shown when idle) */}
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
    </div>
  );
}
