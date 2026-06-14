// ============================================================
// Apify Google Maps Scraper Types
// ============================================================

export interface ApifyInput {
  searchStringsArray: string[];
  locationQuery: string;
  maxCrawledPlacesPerSearch: number;
  language: string;
  countryCode: string;
  scrapePlaceDetailPage: boolean;
  maxReviews: number;
}

export interface ApifyPlaceResult {
  title: string;
  placeId: string;
  address: string | null;
  location: { lat: number; lng: number };
  categories: string[];
  categoryName: string | null;
  totalScore: number | null;
  reviewsCount: number | null;
  url: string;
  price: string | null;
  imageUrl: string | null;
  street: string | null;
  city: string | null;
  countryCode: string | null;
  postalCode: string | null;
  state: string | null;
  neighborhood: string | null;
  website: string | null;
  phones: string[];
  emails: string[];
  permanentlyClosed: boolean;
  temporarilyClosed: boolean;
  openingHours: OpeningHours[];
  scrapedAt: string;
}

export interface OpeningHours {
  day: string;
  hours: string[];
}

// ============================================================
// GeoDirectory CSV Types
// ============================================================

export interface GeoDirectoryRow {
  post_title: string;
  post_content: string;
  post_status: string;
  post_address: string;
  post_city: string;
  post_latitude: number;
  post_longitude: number;
  post_tags: string;
  post_category: string;
  post_phone: string;
  post_website: string;
  post_zip: string;
  post_country: string;
  post_region: string;
  post_featured_image: string;
  post_hours: string;
}

// ============================================================
// API Request/Response Types
// ============================================================

export interface ScrapeRequest {
  apiToken: string;
  searchTerms: string;
  location: string;
  maxResults: number;
  countryCode: string;
  language: string;
  scrapeDetail: boolean;
}

export interface ScrapeResponse {
  success: boolean;
  runId: string;
  message: string;
}

export interface ScrapeStatusRequest {
  runId: string;
  apiToken: string;
}

export interface ScrapeStatusResponse {
  success: boolean;
  status: 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'ABORTED' | 'TIMING_OUT' | 'TIMED-OUT' | 'READY';
  datasetId?: string;
  message: string;
  stats?: {
    inputCount: number;
    outputCount: number;
    durationMillis: number;
  };
}

export interface ScrapeResultsRequest {
  datasetId: string;
  apiToken: string;
}

export interface ScrapeResultsResponse {
  success: boolean;
  data: ApifyPlaceResult[];
  count: number;
  message: string;
}

export interface ConvertRequest {
  results: ApifyPlaceResult[];
  selectedIndices?: number[];
}

export interface ConvertResponse {
  success: boolean;
  csv: string;
  rowCount: number;
  message: string;
}

// ============================================================
// App State Types
// ============================================================

export type JobStatus = 'idle' | 'configuring' | 'starting' | 'running' | 'polling' | 'completed' | 'error';

export interface ScrapeConfig {
  apiToken: string;
  searchTerms: string;
  location: string;
  maxResults: number;
  countryCode: string;
  language: string;
  scrapeDetail: boolean;
}

export interface ResultStats {
  total: number;
  withRatings: number;
  withWebsites: number;
  withPhones: number;
  permanentlyClosed: number;
  temporarilyClosed: number;
  averageRating: number;
}

// ============================================================
// Country Code Mapping
// ============================================================

export const COUNTRY_CODE_MAP: Record<string, string> = {
  nz: 'New Zealand',
  au: 'Australia',
  gb: 'United Kingdom',
  us: 'United States',
  ca: 'Canada',
  de: 'Germany',
  fr: 'France',
  my: 'Malaysia',
  id: 'Indonesia',
  sg: 'Singapore',
  ae: 'United Arab Emirates',
  sa: 'Saudi Arabia',
  tr: 'Turkey',
  pk: 'Pakistan',
  bd: 'Bangladesh',
  in: 'India',
  eg: 'Egypt',
  za: 'South Africa',
};
