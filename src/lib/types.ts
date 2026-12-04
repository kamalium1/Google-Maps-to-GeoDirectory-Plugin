// Core shared types for the app.

export interface OpeningHours {
  // day -> list of time ranges, e.g. "09:00-17:00"
  [day: string]: string[];
}

export interface Place {
  id: string;
  placeId?: string;
  title: string;
  description?: string;
  address?: string;
  city?: string;
  region?: string;
  country?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  website?: string;
  email?: string;
  rating?: number;
  reviewsCount?: number;
  priceLevel?: string;
  categories?: string[];
  openingHours?: OpeningHours;
  imageUrl?: string;
  aiDescription?: string;
  aiCategory?: string;
  tags?: string[];
  source: "apify" | "demo" | "csv" | "ai";
  createdAt: string;
  updatedAt: string;
}

export interface ScrapeConfig {
  searchTerms: string;
  location: string;
  country: string;
  language: string;
  maxResults: number;
  apifyToken: string;
}

export type JobStatus =
  | "idle"
  | "starting"
  | "running"
  | "ready"
  | "succeeded"
  | "failed"
  | "canceled";

export interface ScrapeJob {
  id: string;
  status: JobStatus;
  progress: number; // 0..1
  message?: string;
  startedAt?: string;
  finishedAt?: string;
  resultsCount?: number;
}

export type ViewMode = "table" | "grid";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  /** Client-only marker: this reply was interrupted via the Stop button. */
  stopped?: boolean;
}

/** Shape of a single Apify Google Places result item (subset we use). */
export interface ApifyPlaceItem {
  title?: string;
  description?: string;
  placeId?: string;
  address?: string;
  city?: string;
  region?: string;
  country?: string;
  postalCode?: string;
  location?: { lat?: number; lng?: number };
  phone?: string;
  website?: string;
  email?: string;
  totalScore?: number;
  reviewsCount?: number;
  priceLevel?: string;
  categories?: string[];
  openingHours?: OpeningHours | string;
  imageUrl?: string;
}

/** Data-quality check result for a place. */
export interface QualityCheck {
  hasCoordinates: boolean;
  hasPhone: boolean;
  hasWebsite: boolean;
  hasAddress: boolean;
  hasRating: boolean;
  hasOpeningHours: boolean;
  hasImage: boolean;
  score: number; // 0..100
}

/** Result of GET /api/ai/health — AI service self-check (never exposes secrets). */
export interface AIHealthReport {
  ok: boolean;
  /** Where the effective SDK config comes from. */
  source: "env" | "file" | "none";
  configured: {
    baseUrl: boolean;
    apiKey: boolean;
    token: boolean;
    chatId: boolean;
    userId: boolean;
    model: boolean;
  };
  blobConfigured: boolean;
  test: {
    ok: boolean;
    latencyMs: number;
    reply?: string;
    error?: string;
  };
  hints: string[];
}
