# Task ID: 2 - MosqueMap Component Creation

**Agent:** Sub-agent (Map Feature)
**Status:** Completed

## Work Done

### 1. Installed Dependencies
- `leaflet@1.9.4` - Interactive map library
- `@types/leaflet@1.9.21` - TypeScript type definitions

### 2. Created `/src/components/MosqueMap.tsx`
A fully-featured interactive Leaflet map component with the following:

#### Architecture
- **`MosqueMap`** (exported) - Outer wrapper component with Card UI, header, legend, and loading state
- **`MapInner`** - Inner component that handles Leaflet initialization and marker management
- **`createMosqueIcon()`** - Generates custom SVG mosque-themed marker icons as data URIs

#### Key Features
- **SSR-safe**: Uses `useSyncExternalStore` to detect client-side rendering, avoiding the Next.js SSR `window is not defined` error
- **Dynamic import**: Leaflet and its CSS are loaded asynchronously via `import('leaflet')` inside a `useEffect`
- **Custom green markers**: SVG-based mosque pin icons (emerald green for open, red for closed)
- **Rich popups**: Each marker shows mosque name, address, rating (with star), phone number, closed status badge, and a "View on Google Maps" link
- **Auto-fit bounds**: Map automatically zooms to fit all markers with padding
- **Responsive**: Works on mobile and desktop with proper resize handling
- **Max height 500px**: Card container with fixed height map area
- **OpenStreetMap tiles**: Uses `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` with proper attribution
- **Custom Leaflet styling**: Emerald/teal themed zoom controls, styled popups, and attribution bar

#### Props Interface
```typescript
interface MosqueMapProps {
  places: ApifyPlaceResult[];
}
```
Uses `import type { ApifyPlaceResult } from '@/lib/types'`

#### Design
- Emerald/teal green theme matching the existing app
- Card with header showing "Interactive Map", location count, and open/closed legend
- Loading spinner overlay while Leaflet loads
- Styled popups with rounded corners and shadows
- Custom zoom controls with emerald colors

### 3. Lint
- Fixed `react-hooks/set-state-in-effect` lint error by replacing `useState` + `useEffect` mount detection with `useSyncExternalStore`
- ESLint passes with zero errors

### Files Modified
- **Created**: `/src/components/MosqueMap.tsx` (331 lines)
- **Modified**: `package.json` (added leaflet, @types/leaflet)
- **Modified**: `bun.lock` (updated)

### Important Notes
- The component is **not yet integrated** into `page.tsx` per task instructions ("Do NOT modify the main page.tsx yet")
- Integration would involve importing `MosqueMap` and rendering it with the `places` data after scraping/loading demo data
- Clustering was not implemented (justified: adds complexity and another dependency; with ~20-50 markers in NZ, clustering isn't critical)
- The `leaflet/dist/leaflet.css` is imported dynamically alongside the library to avoid SSR issues
