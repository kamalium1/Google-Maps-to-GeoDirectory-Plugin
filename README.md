# Diriya — Google Maps to GeoDirectory (Enhanced)

A Next.js 16 web application that scrapes places from **Google Maps** using the
[Apify Google Places Crawler](https://apify.com/compass/crawler-google-places),
enriches them with **AI**, and exports them as a **WordPress GeoDirectory**
plugin CSV import file (plus KML, GeoJSON, JSON, vCard, WordPress WXR XML, and
a printable report).

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8) ![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

### Scraping
- **Apify Google Places Crawler** integration — scrape any search term
  (mosques, restaurants, cafes, clinics, …) for any location.
- Configurable search terms, location, country, language, and max results.
- Real-time job status polling with progress indicators.
- **Load Demo Data** instantly (32 sample New Zealand mosques) for token-free
  exploration.

### AI (powered by Z.ai)
- **AI Assistant chatbot** — streaming (SSE) replies with a Stop button; the
  assistant reasons over the actual scraped places.
- **AI description generator** — generate rich, marketing-friendly
  descriptions for each place.
- **AI auto-categorization** — let the LLM assign a directory category to each
  place.
- **Web-search enrichment** — pull extra info + sources from the web for a
  place.
- **AI image generation** — generate a representative image for a place.

### Data Management
- **Results table** with sortable columns, region/category/rating filters, and
  full-text search.
- **Grid view** with hover animations for visual browsing.
- **Inline editing** — edit name, city, address, phone, and website directly in
  the table.
- **Bulk edit** — select multiple places and update a field for all at once.
- **Data-quality indicators** — visual dot per row (good / partial / poor).
- **CSV import & merge** — upload an existing GeoDirectory CSV to compare and
  merge.
- **Place detail dialog** with full info, prayer times, Qibla compass, and AI
  tools.

### Analytics Dashboard
- Overview cards: total places, average rating, top region, coverage, data
  completeness.
- Rating distribution chart, regional comparison (top 10), category breakdown
  (CSS donut), data-quality radial, top-rated leaderboard.

### Visualization
- **Interactive Leaflet map** with custom emerald markers and popups.
- **Side-by-side comparison** of any two places with difference highlighting.
- **Prayer times** via the Aladhan API with a **Qibla direction compass**.

### Export Formats
| Format | Use Case |
|--------|----------|
| **GeoDirectory CSV** | WordPress GeoDirectory plugin import |
| **WordPress WXR XML** | WordPress Tools → Import (generic importer) |
| **KML** | Google Earth / GIS tools |
| **GeoJSON** | Web maps and GeoJSON-compatible tools |
| **JSON** | Raw data for developers |
| **vCard** | Contact / address-book import |
| **Print Report** | Printable HTML report with statistics |

### UI/UX
- Light / Dark / System theme toggle.
- Emerald/teal Islamic-themed design with geometric patterns.
- Framer Motion animations (fade, stagger, scale, slide).
- Custom emerald scrollbar and shimmer loading skeletons.
- Fully responsive (mobile-first).
- Sticky footer.

---

## Technology Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 4 + shadcn/ui (New York)
- **Maps:** React-Leaflet
- **Charts:** Recharts
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **State:** Zustand (persisted to localStorage)
- **AI:** Z.ai SDK (`z-ai-web-dev-sdk`) — LLM, web search, image generation
- **Scraping:** Apify Google Places Crawler (`compass/crawler-google-places`)
- **Prayer Times:** Aladhan API

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ or [Bun](https://bun.sh/)
- An [Apify](https://apify.com/) account with an API token (optional — the demo
  dataset works without one)
- A WordPress site with the [GeoDirectory](https://wpgeodirectory.com/) plugin
  installed (for importing the CSV)

### Installation

```bash
# Clone the repository
git clone https://github.com/kamalium1/Google-Maps-to-GeoDirectory-Plugin.git
cd Google-Maps-to-GeoDirectory-Plugin

# Install dependencies
bun install   # or npm install

# Set up the environment (optional — only needed for AI features)
cp .env.example .env
# Add your ZAI_BASE_URL / ZAI_API_KEY (or create a .z-ai-config file)

# Start the development server
bun run dev   # or npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Using the App

1. **Scrape** — On the **Scrape** tab, enter your Apify API token, set search
   terms (e.g. `mosque, masjid`), location, and max results, then click
   **Start Scraping**. To explore without a token, click **Load Demo Data**.
2. **Review** — On the **Results** tab, view, filter, search, sort, and edit
   the scraped data. Open any place for the detail dialog with AI tools.
3. **Analyze** — On the **Dashboard** tab, see statistics, charts, and
   top-rated places.
4. **Map** — On the **Map** tab, see all places on an interactive map and
   compare any two.
5. **Export** — On the **Export** tab, download the GeoDirectory CSV (or WXR
   XML, KML, GeoJSON, JSON, vCard, or a print report).
6. **AI Assistant** — On the **AI Assistant** tab, chat with Diriya AI about
   your data and run AI tools (descriptions, categorize, enrich, image).

### Importing into WordPress GeoDirectory

1. Download the **GeoDirectory CSV** from the Export tab.
2. In your WordPress admin, go to **GeoDirectory → CSV Import/Export**.
3. Upload the CSV file.
4. Map the columns (the CSV is pre-formatted to match GeoDirectory's expected
   columns: `post_title`, `post_address`, `post_city`, `post_latitude`,
   `post_longitude`, etc.).
5. Click **Import**.

---

## Deploying to Vercel

The app runs on Vercel as-is. One thing to configure: **the AI features**.

The `z-ai-web-dev-sdk` normally reads a `.z-ai-config` JSON file, which can't
exist on serverless (read-only filesystem). The app therefore bootstraps the
SDK from **environment variables** at runtime. Set these in
**Project Settings → Environment Variables**:

| Variable | Required | Description |
|----------|----------|-------------|
| `ZAI_BASE_URL` | For AI features | Your Z.ai API base URL — the `baseUrl` value from `.z-ai-config` |
| `ZAI_API_KEY` | For AI features | Your Z.ai API key — the `apiKey` value from `.z-ai-config` |
| `ZAI_TOKEN` | For AI features | **Required** by the Z.ai API (requests without it are rejected with *"missing X-Token header"*) — the `token` value from `.z-ai-config` |
| `ZAI_CHAT_ID` / `ZAI_USER_ID` | Optional | Extra SDK session identifiers from `.z-ai-config` |
| `ZAI_MODEL` | Optional | Chat model override. Not needed on the Z.ai endpoint (auto-selected); **required** if `ZAI_BASE_URL` points to an OpenAI-compatible endpoint such as `https://api.z.ai/api/paas/v4` (e.g. `glm-4.6`) |
| `BLOB_READ_WRITE_TOKEN` | Optional | Vercel Blob token — persists AI-generated images as real, cacheable URLs instead of inline base64 data URLs. Create a Blob store in Vercel project settings. |

All `ZAI_*` values live in the `.z-ai-config` file inside your Z.ai Code
environment — run `cat ~/.z-ai-config` (or `cat /etc/.z-ai-config`) there and
copy the fields. **After changing environment variables, redeploy the
project** — existing deployments keep the values they were built with.

If the AI vars are missing, the app still works (scraping, demo data, editing,
map, exports) — AI routes return a clear `503 AI_NOT_CONFIGURED` message with
setup instructions instead of failing opaquely.

### Verifying the AI setup (self-check)

The **AI Assistant tab** runs a self-check when it opens and shows a status
banner ("AI service connected" / "AI service needs attention") with concrete
fix instructions. The same diagnostics are available as an endpoint:

```bash
curl https://<your-app>.vercel.app/api/ai/health
```

It reports which values are configured (booleans only — never the secrets
themselves), makes a tiny live test request, and returns actionable hints for
the most common failure modes (missing `ZAI_TOKEN`, missing model on
OpenAI-compatible endpoints, unreachable base URL, …). Chat requests that
return an empty response surface a real error message instead of a silent
failure.

`vercel.json` pins the framework and the `syd1` (Sydney) region — change or
remove `regions` if you deploy elsewhere. API routes declare
`export const maxDuration = 60` so long LLM/Apify calls aren't cut off at the
default 10s limit.

---

## How It Works

```
Google Maps → Apify Google Places Crawler → Diriya (Next.js) → GeoDirectory CSV → WordPress
   (source)        (scraping API)            (transform + AI)     (output)         (import)
```

1. The app sends a search request to the Apify Google Places Crawler actor with
   your search terms and location.
2. Apify scrapes Google Maps and returns structured data (title, address,
   coordinates, phone, website, rating, reviews, opening hours, …).
3. The app transforms the Apify output into GeoDirectory-compatible CSV columns
   — and optionally enriches it with AI descriptions, categories, and images.
4. You download the CSV and import it into your WordPress GeoDirectory site.

---

## Scripts

| Script | Description |
|--------|-------------|
| `bun run dev` | Start the development server (port 3000) |
| `bun run build` | Build for production |
| `bun run start` | Start the production server |
| `bun run lint` | Run ESLint |

---

## Project Structure

```
src/
├── app/
│   ├── api/                  # API routes (Apify proxy, AI, prayer times)
│   │   ├── scrape/           # Start + poll Apify jobs
│   │   ├── ai/               # chat, describe, categorize, enrich, image, health
│   │   └── prayer-times/     # Aladhan API proxy
│   ├── layout.tsx            # Root layout with theme provider
│   ├── page.tsx              # Main page with 6 tabs
│   └── globals.css           # Global styles + emerald theme
├── components/
│   ├── ui/                   # shadcn/ui components
│   ├── AppShell / Header / Footer / TabsBar / ThemeToggle
│   ├── ScrapePanel.tsx
│   ├── results/              # ResultsView, table, grid, detail, bulk-edit, csv-import
│   ├── dashboard/            # StatisticsDashboard
│   ├── map/                  # PlaceMap (Leaflet), MapView, PrayerTimes, PlaceComparison
│   ├── export/               # ExportPanel
│   └── assistant/            # AIAssistantTab + AI tool dialogs
└── lib/
    ├── types.ts              # TypeScript types
    ├── store.ts              # Zustand store (persisted)
    ├── demo-data.ts          # 32 sample NZ mosques
    ├── csv-convert.ts        # Apify → Place, Place → GeoDirectory CSV, CSV parser
    ├── export-utils.ts       # KML, GeoJSON, JSON, vCard, WXR, print report
    └── ai.ts                 # Server-only AI helpers (z-ai-web-dev-sdk)
```

---

## License

MIT
