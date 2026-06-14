# Task ID: 5 - Export Utility Functions

**Agent:** Export Utils Agent
**Status:** Completed

## Work Done

Created `/home/z/my-project/src/lib/export-utils.ts` with three export format functions:

### 1. `convertToKML(places: ApifyPlaceResult[]): string`
- Converts ApifyPlaceResult[] to KML XML format for Google Earth
- Includes Document-level name ("NZ Mosques") and description
- Defines a shared `mosqueStyle` with green icon color (`ff00ff00`) and scale 1.2
- Each place becomes a Placemark with:
  - `<name>` — mosque title (XML-escaped)
  - `<description>` — CDATA-wrapped HTML with address, phone, website, rating (star icons), opening hours, categories, Google Maps link, and closure status badges
  - `<styleUrl>#mosqueStyle</styleUrl>`
  - `<ExtendedData>` with 24 Data fields (placeId, title, address, coordinates, rating, categories, etc.)
  - `<Point><coordinates>lng,lat,0</coordinates></Point>`
- Deduplicates by placeId
- Returns valid empty KML document when input is empty
- Full XML escaping for special characters (`&`, `<`, `>`, `"`, `'`)

### 2. `convertToGeoJSON(places: ApifyPlaceResult[]): string`
- Converts ApifyPlaceResult[] to GeoJSON FeatureCollection
- Each place becomes a Feature with:
  - Point geometry `[lng, lat]` (GeoJSON standard coordinate order)
  - Properties object containing all ApifyPlaceResult fields
- Deduplicates by placeId
- Returns empty FeatureCollection when input is empty
- Pretty-printed with 2-space indentation

### 3. `convertToVCard(place: ApifyPlaceResult): string`
- Converts a single ApifyPlaceResult to vCard 3.0 format
- Fields included:
  - `FN` — formatted name (title)
  - `N` — structured name (split title into family/given)
  - `ADR;TYPE=WORK` — structured address (PO Box;Extended;Street;City;Region;Postal;Country)
  - `TEL;TYPE=WORK,VOICE` — phone numbers (one per line)
  - `EMAIL;TYPE=WORK` — email addresses
  - `URL;TYPE=WORK` — website URL
  - `GEO` — latitude,longitude coordinates
  - `NOTE` — rating, categories, status, opening hours, Google Maps link
  - `PHOTO;VALUE=URI` — image URL
- Implements RFC 6350 line folding (75-char max per line)
- Proper vCard escaping for backslashes, commas, and semicolons
- Uses CRLF line endings per vCard spec

### Helper Functions
- `escapeXml(value)` — XML entity escaping
- `safeStr(value)` — null-safe string conversion
- `safeNum(value)` — null-safe number conversion
- `formatHours(hours)` — opening hours to readable text
- `buildKmlDescription(place)` — HTML description for KML Placemark
- `buildKmlExtendedData(place)` — ExtendedData XML for KML Placemark
- `foldVCardLine(line)` — RFC 6350 line folding
- `escapeVCard(value)` — vCard text escaping

### Quality
- ESLint passes with zero errors
- All null/undefined fields handled gracefully
- No UI components — pure utility file
