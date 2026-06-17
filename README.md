# Google Maps to GeoDirectory WP

A Next.js web application that scrapes places from **Google Maps** using the [Apify Google Places Crawler](https://apify.com/compass/crawler-google-places) and converts the results into a **WordPress GeoDirectory** plugin CSV import file.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8) ![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

### Scraping
- **Apify Google Places Crawler** integration — scrape any search term (mosques, restaurants, cafes, etc.) for any location
- Configurable search terms, location, country, language, and max results
- Real-time job status polling with progress indicators
- Load demo data instantly (40 sample NZ mosques) for offline exploration

### Data Management
- **Results table** with sortable columns, region-based filtering, and full-text search
- **Grid view** with hover animations for visual browsing
- **Inline editing** — edit name, city, address, phone, and website directly in the table
- **Bulk edit** — select multiple places and update a field for all at once
- **Data validation** — visual indicators for coordinate, phone, and URL quality
- **CSV import & merge** — upload an existing GeoDirectory CSV to compare and merge

### Analytics Dashboard
- Overview cards: total places, average rating, top region, coverage, data completeness
- Rating distribution chart
- Regional comparison (top 10 regions)
- Category breakdown (CSS donut chart)
- Top-rated places leaderboard
- Data quality metrics (address, phone, website, rating, opening hours completeness)

### Visualization
- **Interactive Leaflet map** with custom markers and popups
- **Mosque detail dialog** with full information, prayer times, and Qibla compass
- **Side-by-side comparison** of any two places with difference highlighting
- **Prayer times** via the Aladhan API with Qibla direction compass

### Export Formats
| Format | Use Case |
|--------|----------|
| **GeoDirectory CSV** | WordPress GeoDirectory plugin import |
| **KML** | Google Earth / GIS tools |
| **GeoJSON** | Web maps and GeoJSON-compatible tools |
| **JSON** | Raw data for developers |
| **vCard** | Contact/address book import |
| **Print Report** | Printable HTML report with statistics |

### UI/UX
- Light / Dark / System theme toggle
- Emerald/teal Islamic-themed design
- Framer Motion animations (fade, stagger, scale, slide)
- Islamic geometric patterns and Bismillah header
- Custom emerald scrollbar and shimmer loading skeletons
- Fully responsive (mobile-first)
- Copy-to-clipboard for CSV data

---

## Technology Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 4 + shadcn/ui (New York)
- **Maps:** React-Leaflet
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **API:** Apify Google Places Crawler (`compass/crawler-google-places`)
- **Prayer Times:** Aladhan API

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ or [Bun](https://bun.sh/)
- An [Apify](https://apify.com/) account with an API token
- A WordPress site with the [GeoDirectory](https://wpgeodirectory.com/) plugin installed (for importing the CSV)

### Installation

```bash
# Clone the repository
git clone https://github.com/kamalium1/Google-Maps-to-GeoDirectory-Plugin.git
cd Google-Maps-to-GeoDirectory-Plugin

# Install dependencies
bun install
# or
npm install

# Set up the environment
cp .env.example .env
# Edit .env if you need a custom database URL

# Push the database schema
bun run db:push

# Start the development server
bun run dev
# or
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Using the App

1. **Configure** — Go to the **Configure** tab. Enter your Apify API token, set search terms (e.g., `mosque, masjid`), location (e.g., `New Zealand`), and max results.
2. **Scrape** — Click **Start Scraping**. The app calls the Apify API and polls until the job is complete.
   - To explore without an Apify token, click **Load Demo Data** instead.
3. **Review** — Go to the **Results** tab to view, filter, search, sort, and edit the scraped data.
4. **Analyze** — Go to the **Dashboard** tab for statistics, charts, and top-rated places.
5. **Map** — Go to the **Map** tab to see all places on an interactive map.
6. **Export** — Go to the **Export** tab to download the GeoDirectory CSV (or KML, GeoJSON, JSON, vCard).

### Importing into WordPress GeoDirectory

1. Download the **GeoDirectory CSV** from the Export tab.
2. In your WordPress admin, go to **GeoDirectory → CSV Import/Export**.
3. Upload the CSV file.
4. Map the columns (the CSV is pre-formatted to match GeoDirectory's expected columns: `post_title`, `post_address`, `post_city`, `post_latitude`, `post_longitude`, etc.).
5. Click **Import**.

---

## How It Works

```
Google Maps  →  Apify Google Places Crawler  →  Next.js App  →  GeoDirectory CSV  →  WordPress
   (source)         (scraping API)            (transform)        (output)           (import)
```

1. The app sends a search request to the Apify Google Places Crawler actor with your search terms and location.
2. Apify scrapes Google Maps and returns structured data (title, address, coordinates, phone, website, rating, reviews, opening hours, etc.).
3. The app transforms the Apify output into GeoDirectory-compatible CSV columns.
4. You download the CSV and import it into your WordPress GeoDirectory site.

---

## Project Structure

```
src/
├── app/
│   ├── api/                  # API routes (Apify proxy, image generation)
│   ├── layout.tsx            # Root layout with theme provider
│   ├── page.tsx              # Main page with 5 tabs
│   └── globals.css           # Global styles
├── components/
│   ├── ui/                   # shadcn/ui components
│   ├── MosqueMap.tsx         # Leaflet map
│   ├── MosqueDetailDialog.tsx
│   ├── StatisticsDashboard.tsx
│   ├── MosqueComparison.tsx
│   ├── PrayerTimes.tsx
│   ├── BulkEditDialog.tsx
│   ├── CsvImportMerge.tsx
│   ├── ThemeProvider.tsx
│   ├── ThemeToggle.tsx
│   ├── BismillahHeader.tsx
│   ├── IslamicPattern.tsx
│   └── ...
└── lib/
    ├── types.ts              # TypeScript types
    ├── demo-data.ts          # 40 sample NZ mosques
    ├── csv-convert.ts        # Apify → GeoDirectory CSV conversion
    └── export-utils.ts       # KML, GeoJSON, vCard exporters
```

---

## Scripts

| Script | Description |
|--------|-------------|
| `bun run dev` | Start the development server (port 3000) |
| `bun run build` | Build for production |
| `bun run start` | Start the production server |
| `bun run lint` | Run ESLint |
| `bun run db:push` | Push Prisma schema to the database |
| `bun run db:generate` | Generate Prisma client |

---

## License

MIT
