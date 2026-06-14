'use client';

import {
  MapPin, Phone, Globe, Star, Clock, ExternalLink,
  Navigation, Mail, FileDown, CircleDot, ChevronDown, ChevronRight,
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MosqueIcon } from '@/components/MosqueIcon';
import { PrayerTimes } from '@/components/PrayerTimes';
import type { ApifyPlaceResult } from '@/lib/types';

interface MosqueDetailDialogProps {
  place: ApifyPlaceResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerateCsv?: (place: ApifyPlaceResult) => void;
}

// Day ordering helper for consistent display order
const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function StatusBadge({ place }: { place: ApifyPlaceResult }) {
  if (place.permanentlyClosed) {
    return (
      <Badge variant="destructive" className="text-xs gap-1">
        <CircleDot className="h-3 w-3" />
        Permanently Closed
      </Badge>
    );
  }
  if (place.temporarilyClosed) {
    return (
      <Badge variant="outline" className="text-xs gap-1 border-amber-300 text-amber-700 bg-amber-50">
        <Clock className="h-3 w-3" />
        Temporarily Closed
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-xs gap-1 border-emerald-300 text-emerald-700 bg-emerald-50">
      <CircleDot className="h-3 w-3" />
      Open
    </Badge>
  );
}

function StarRating({ score, count }: { score: number | null; count: number | null }) {
  if (score === null) {
    return <span className="text-sm text-muted-foreground">No rating available</span>;
  }

  const fullStars = Math.floor(score);
  const hasHalf = score - fullStars >= 0.3;
  const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: fullStars }).map((_, i) => (
          <Star key={`full-${i}`} className="h-4 w-4 fill-amber-400 text-amber-400" />
        ))}
        {hasHalf && (
          <div className="relative">
            <Star className="h-4 w-4 text-amber-400/30" />
            <div className="absolute inset-0 overflow-x-clip" style={{ width: '50%' }}>
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            </div>
          </div>
        )}
        {Array.from({ length: emptyStars }).map((_, i) => (
          <Star key={`empty-${i}`} className="h-4 w-4 text-amber-400/30" />
        ))}
      </div>
      <span className="text-sm font-semibold text-foreground">{score.toFixed(1)}</span>
      {count !== null && (
        <span className="text-xs text-muted-foreground">({count} review{count !== 1 ? 's' : ''})</span>
      )}
    </div>
  );
}

function OpeningHoursSection({ hours }: { hours: ApifyPlaceResult['openingHours'] }) {
  if (!hours || hours.length === 0) {
    return <span className="text-sm text-muted-foreground">No opening hours available</span>;
  }

  // Sort by day order
  const sorted = [...hours].sort(
    (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day)
  );

  // Determine current day
  const currentDayIndex = new Date().getDay();
  const todayName = DAY_ORDER[currentDayIndex === 0 ? 6 : currentDayIndex - 1];

  return (
    <div className="space-y-1">
      {sorted.map((entry) => {
        const isToday = entry.day === todayName;
        return (
          <div
            key={entry.day}
            className={`flex items-center justify-between py-1.5 px-2 rounded-md text-sm ${
              isToday ? 'bg-emerald-50 font-medium' : ''
            }`}
          >
            <span className={`flex items-center gap-2 ${isToday ? 'text-emerald-700' : 'text-muted-foreground'}`}>
              {isToday && <CircleDot className="h-3 w-3 text-emerald-600" />}
              {entry.day}
            </span>
            <span className={isToday ? 'text-emerald-700' : 'text-foreground'}>
              {entry.hours.length > 0 ? entry.hours.join(', ') : 'Closed'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function MosqueDetailDialog({
  place, open, onOpenChange, onGenerateCsv,
}: MosqueDetailDialogProps) {
  if (!place) return null;

  const googleMapsUrl = place.url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.title)}&query_place_id=${place.placeId}`;
  const coordinatesUrl = `https://www.google.com/maps?q=${place.location.lat},${place.location.lng}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] p-0 gap-0 overflow-hidden">
        {/* Header with emerald gradient */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-5">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm mt-0.5">
                <MosqueIcon className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-white text-lg leading-tight">
                  {place.title}
                </DialogTitle>
                <DialogDescription className="text-emerald-100 mt-1">
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {place.categoryName && (
                      <Badge className="bg-white/20 text-white border-white/30 text-xs hover:bg-white/30">
                        {place.categoryName}
                      </Badge>
                    )}
                    <StatusBadge place={place} />
                  </div>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Scrollable Content */}
        <ScrollArea className="max-h-[calc(80vh-120px)]">
          <div className="px-6 py-5 space-y-5">
            {/* Contact Section */}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Contact Information
              </h3>
              <div className="space-y-3">
                {place.address && (
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-emerald-100 rounded-md mt-0.5">
                      <MapPin className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{place.address}</p>
                      {(place.city || place.state || place.postalCode) && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {[place.city, place.state, place.postalCode].filter(Boolean).join(', ')}
                        </p>
                      )}
                      {place.neighborhood && (
                        <p className="text-xs text-muted-foreground">{place.neighborhood}</p>
                      )}
                    </div>
                  </div>
                )}

                {place.phones && place.phones.length > 0 && (
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-emerald-100 rounded-md mt-0.5">
                      <Phone className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="space-y-1">
                      {place.phones.map((phone, i) => (
                        <a
                          key={i}
                          href={`tel:${phone}`}
                          className="text-sm text-emerald-700 hover:underline block"
                        >
                          {phone}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {place.website && (
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-emerald-100 rounded-md mt-0.5">
                      <Globe className="h-4 w-4 text-emerald-600" />
                    </div>
                    <a
                      href={place.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-emerald-700 hover:underline flex items-center gap-1 break-all"
                    >
                      {place.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </div>
                )}

                {place.emails && place.emails.length > 0 && (
                  <div className="flex items-start gap-3">
                    <div className="p-1.5 bg-emerald-100 rounded-md mt-0.5">
                      <Mail className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="space-y-1">
                      {place.emails.map((email, i) => (
                        <a
                          key={i}
                          href={`mailto:${email}`}
                          className="text-sm text-emerald-700 hover:underline block"
                        >
                          {email}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <Separator />

            {/* Rating Section */}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Rating & Reviews
              </h3>
              <StarRating score={place.totalScore} count={place.reviewsCount} />
            </section>

            <Separator />

            {/* Location Section */}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Location Coordinates
              </h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Navigation className="h-4 w-4 text-emerald-600" />
                  <div>
                    <p className="text-xs text-muted-foreground">Latitude</p>
                    <p className="text-sm font-mono font-medium">{place.location.lat.toFixed(6)}</p>
                  </div>
                </div>
                <div className="w-px h-8 bg-border" />
                <div className="flex items-center gap-2">
                  <Navigation className="h-4 w-4 text-emerald-600 rotate-90" />
                  <div>
                    <p className="text-xs text-muted-foreground">Longitude</p>
                    <p className="text-sm font-mono font-medium">{place.location.lng.toFixed(6)}</p>
                  </div>
                </div>
              </div>
            </section>

            <Separator />

            {/* Opening Hours Section */}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                <Clock className="h-3.5 w-3.5" />
                Opening Hours
              </h3>
              <OpeningHoursSection hours={place.openingHours} />
            </section>

            <Separator />

            {/* Prayer Times Section */}
            <section>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                <Clock className="h-3.5 w-3.5" />
                Prayer Times
              </h3>
              <PrayerTimes
                latitude={place.location.lat}
                longitude={place.location.lng}
                locationName={place.title}
              />
            </section>

            <Separator />

            {/* Categories Section */}
            {place.categories && place.categories.length > 0 && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Categories
                </h3>
                <div className="flex flex-wrap gap-2">
                  {place.categories.map((category, i) => (
                    <Badge
                      key={i}
                      variant="secondary"
                      className="text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200"
                    >
                      {category}
                    </Badge>
                  ))}
                </div>
              </section>
            )}

            <Separator />

            {/* Additional Info */}
            {(place.countryCode || place.price) && (
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                  Additional Information
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {place.countryCode && (
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs text-muted-foreground">Country</p>
                      <p className="text-sm font-medium">{place.countryCode.toUpperCase()}</p>
                    </div>
                  )}
                  {place.price && (
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <p className="text-xs text-muted-foreground">Price Level</p>
                      <p className="text-sm font-medium">{place.price}</p>
                    </div>
                  )}
                  {place.placeId && (
                    <div className="p-3 bg-muted/50 rounded-lg col-span-2">
                      <p className="text-xs text-muted-foreground">Google Place ID</p>
                      <p className="text-xs font-mono text-muted-foreground break-all">{place.placeId}</p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </ScrollArea>

        {/* Footer Action Buttons */}
        <div className="border-t px-6 py-4 bg-muted/30">
          <div className="flex flex-col sm:flex-row gap-2">
            {onGenerateCsv && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onGenerateCsv(place)}
                className="gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                <FileDown className="h-3.5 w-3.5" />
                Generate CSV for this entry
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              asChild
              className="gap-1.5"
            >
              <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                View on Google Maps
              </a>
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="gap-1.5"
            >
              <a href={coordinatesUrl} target="_blank" rel="noopener noreferrer">
                <MapPin className="h-3.5 w-3.5" />
                Open Coordinates
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
