# Task 3 - MosqueDetailDialog Component

## Agent: Sub-agent
## Status: Completed

### Work Done:
Created `/home/z/my-project/src/components/MosqueDetailDialog.tsx` - a comprehensive mosque detail dialog/modal component.

### Component Features:

1. **Header Section**: 
   - Emerald/teal gradient background (`from-emerald-600 to-teal-600`)
   - MosqueIcon with white backdrop-blur container
   - Mosque name as DialogTitle
   - Category badge + Status badge (Open/Closed/Temporarily Closed)

2. **Contact Information Section**:
   - Address with MapPin icon, showing city/state/postcode and neighborhood
   - Phone numbers as clickable `tel:` links with Phone icon
   - Website as clickable link with Globe icon, cleaned URL display
   - Emails as clickable `mailto:` links with Mail icon

3. **Rating & Reviews Section**:
   - Custom StarRating component with full/half/empty star display
   - Numerical score and review count
   - Graceful handling of null ratings

4. **Location Coordinates Section**:
   - Latitude and Longitude displayed in monospace font with 6 decimal places
   - Navigation icon with rotated variant for longitude
   - Visual separator between lat/lng

5. **Opening Hours Section**:
   - Days sorted in Monday-Sunday order
   - Current day highlighted with emerald background and dot indicator
   - Graceful handling of missing data

6. **Categories Section**:
   - Category badges with emerald-themed styling
   - Flex-wrap for responsive display

7. **Additional Information**:
   - Country code, price level, Google Place ID
   - Only shown when relevant data exists

8. **Footer Action Buttons**:
   - "Generate CSV for this entry" (optional callback prop)
   - "View on Google Maps" (opens place URL or search URL)
   - "Open Coordinates" (opens lat/lng in Google Maps)

### Technical Details:
- Uses `'use client'` directive
- Props: `{ place: ApifyPlaceResult | null; open: boolean; onOpenChange: (open: boolean) => void; onGenerateCsv?: (place: ApifyPlaceResult) => void }`
- Import type from `@/lib/types`
- Uses shadcn/ui components: Dialog, Badge, Button, Separator, ScrollArea
- Uses Lucide icons: MapPin, Phone, Globe, Star, Clock, ExternalLink, Navigation, Mail, FileDown, CircleDot
- Uses custom MosqueIcon component
- Maximum height of 80vh with ScrollArea for overflow
- Responsive layout with sm: breakpoints
- ESLint passes with zero errors
