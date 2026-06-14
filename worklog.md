# NZ Mosques Scraper - Work Log

## Project Overview
A Next.js web application that scrapes mosques/masjids from Google Maps using the Apify Google Maps Scraper API and converts the results into WordPress GeoDirectory plugin CSV import format.

## Task ID: 1 - Initial Build
**Agent:** Main Agent
**Status:** Completed

### Work Done:
- Researched Apify Google Maps Scraper API documentation (https://apify.com/compass/crawler-google-places)
  - Actor ID: compass/crawler-google-places
  - API endpoints for running, checking status, and fetching results
  - Input schema: searchStringsArray, locationQuery, maxCrawledPlacesPerSearch, etc.
  - Output schema: title, placeId, address, location, categories, phones, website, etc.
- Researched WordPress GeoDirectory plugin CSV import format
  - Required columns: post_title, post_content, post_status, post_address, post_city, post_latitude, post_longitude, post_tags, post_category, post_phone, post_website, post_zip, post_country, post_region, post_featured_image, post_hours
- Created type definitions in `/src/lib/types.ts`
- Created API routes:
  - `/api/scrape/route.ts` - Start Apify scraping job
  - `/api/scrape/status/route.ts` - Check scraping job status
  - `/api/scrape/results/route.ts` - Get scraping results
  - `/api/convert/route.ts` - Convert Apify results to GeoDirectory CSV
  - `/api/demo/route.ts` - Demo data endpoint (20 NZ mosques)
- Created frontend page.tsx with full functionality

## Task ID: 2 - Refactoring
**Agent:** Sub-agent
**Status:** Completed

### Work Done:
- Split monolithic page.tsx (1193 lines) into smaller components:
  - `src/components/MosqueIcon.tsx` - Custom mosque SVG icon
  - `src/components/StatsCards.tsx` - Statistics cards
  - `src/components/ScraperConfig.tsx` - Configuration panel
  - `src/components/ScrapingProgress.tsx` - Progress indicator
  - `src/components/ResultsTable.tsx` - Results table
  - `src/components/CsvExport.tsx` - CSV preview and export
- Reduced page.tsx from 1193 → 314 lines
- ESLint passes with zero errors

## Task ID: 3 - Inline Demo Data & CSV Conversion
**Agent:** Main Agent
**Status:** Completed

### Work Done:
- Created `/src/lib/demo-data.ts` with 20 realistic NZ mosque entries (inlined, no API call needed)
- Created `/src/lib/csv-convert.ts` with client-side CSV conversion logic (no API call needed)
- Updated page.tsx to use inline demo data and CSV conversion instead of API calls
- This ensures the core features (demo data loading, CSV export) work even when the server is unstable

## Current Project Status

### Architecture
- **Frontend:** Next.js 16 App Router with React, TypeScript, Tailwind CSS 4, shadcn/ui
- **Backend API Routes:** 5 API endpoints for Apify integration
- **Shared Libraries:** types.ts, demo-data.ts, csv-convert.ts

### Features Implemented
1. ✅ Apify API configuration panel (API token, search terms, location, country, language, max results, scrape detail toggle)
2. ✅ Start scraping job via Apify API
3. ✅ Poll for job status and display progress
4. ✅ Results table with sorting, filtering, row selection
5. ✅ Statistics cards (total places, with ratings, average rating, with websites, with phones, closed)
6. ✅ GeoDirectory CSV conversion with proper field mapping
7. ✅ CSV preview and download
8. ✅ Demo data with 20 realistic NZ mosque entries
9. ✅ Emerald/teal green Islamic-themed design
10. ✅ Responsive layout with sticky footer
11. ✅ Apify field → GeoDirectory field mapping documentation

### Known Issues
- **Server Stability:** The sandbox environment kills the Next.js dev server after ~15-30 requests. This is an environment limitation, not a code issue. The production build also experiences this.
- **Workaround:** The demo data and CSV conversion are now inlined in the frontend, so they work without API calls. The Apify scraping features require the server to be running.

### GeoDirectory CSV Format
The CSV output includes these columns:
- post_title ← title
- post_content ← auto-generated from categories, address, rating
- post_status ← "publish"
- post_address ← address (or street + city + state + postalCode)
- post_city ← city
- post_latitude ← location.lat
- post_longitude ← location.lng
- post_tags ← categories (comma-separated)
- post_category ← categoryName (default: "Mosques")
- post_phone ← phones[0]
- post_website ← website
- post_zip ← postalCode
- post_country ← mapped from countryCode
- post_region ← state
- post_featured_image ← imageUrl
- post_hours ← openingHours formatted as text

### Priority Recommendations for Next Phase
1. Add a map visualization of mosque locations using Leaflet or Google Maps embed
2. Add bulk edit capabilities for the results before export
3. Add more export formats (JSON, KML for Google Earth)
4. Add ability to import existing GeoDirectory CSV for merging
5. Add more NZ regions for granular search
6. Improve styling with more micro-interactions and animations
