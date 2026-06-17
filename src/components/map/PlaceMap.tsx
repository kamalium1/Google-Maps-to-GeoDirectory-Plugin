"use client";

import * as React from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, MapPin, Star, Navigation, Info } from "lucide-react";
import type { Place } from "@/lib/types";

interface PlaceMapProps {
  places: Place[];
  onSelectPlace?: (p: Place) => void;
  selectedId?: string;
}

// Kaaba coordinates (used elsewhere for Qibla; harmless to share).
// const KAABA = { lat: 21.4225, lng: 39.8262 };

/** Default emerald pin marker (mosque emoji on emerald teardrop). */
function makeDefaultIcon(): L.DivIcon {
  return L.divIcon({
    className: "diriya-marker",
    html: `
      <div style="position:relative;width:34px;height:34px;transform:translate(-50%,-100%);">
        <svg viewBox="0 0 24 24" width="34" height="34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="dp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="oklch(0.62 0.15 162)"/>
              <stop offset="100%" stop-color="oklch(0.6 0.11 190)"/>
            </linearGradient>
          </defs>
          <path d="M12 1.5C7.3 1.5 3.5 5.2 3.5 9.9c0 5.6 7.2 12 8.5 12.6 1.3-.6 8.5-7 8.5-12.6 0-4.7-3.8-8.4-8.5-8.4z" fill="url(#dp)" stroke="white" stroke-width="1.4"/>
          <circle cx="12" cy="9.6" r="3.6" fill="white"/>
          <text x="12" y="12" font-size="6.5" text-anchor="middle" fill="oklch(0.5 0.14 162)">🕌</text>
        </svg>
      </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -32],
  });
}

/** Selected marker — larger, gold ring. */
function makeSelectedIcon(): L.DivIcon {
  return L.divIcon({
    className: "diriya-marker diriya-marker-selected",
    html: `
      <div style="position:relative;width:44px;height:44px;transform:translate(-50%,-100%);">
        <span aria-hidden="true" style="position:absolute;inset:-6px;border-radius:9999px;background:oklch(0.72 0.18 40 / 0.25);animation:diriya-pulse 1.6s ease-out infinite;"></span>
        <svg viewBox="0 0 24 24" width="44" height="44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id="sp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="oklch(0.72 0.18 40)"/>
              <stop offset="100%" stop-color="oklch(0.62 0.15 162)"/>
            </linearGradient>
          </defs>
          <path d="M12 1.5C7.3 1.5 3.5 5.2 3.5 9.9c0 5.6 7.2 12 8.5 12.6 1.3-.6 8.5-7 8.5-12.6 0-4.7-3.8-8.4-8.5-8.4z" fill="url(#sp)" stroke="white" stroke-width="1.6"/>
          <circle cx="12" cy="9.6" r="4.2" fill="white"/>
          <text x="12" y="12.5" font-size="8" text-anchor="middle" fill="oklch(0.6 0.18 40)">🕌</text>
        </svg>
      </div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 44],
    popupAnchor: [0, -42],
  });
}

const DEFAULT_ICON = makeDefaultIcon();
const SELECTED_ICON = makeSelectedIcon();

/** Fit map bounds to all markers when places change. */
function FitBounds({
  places,
  selectedId,
}: {
  places: Place[];
  selectedId?: string;
}) {
  const map = useMap();

  // Fit to all markers when the place set changes.
  React.useEffect(() => {
    const pts = places.filter(
      (p) =>
        typeof p.latitude === "number" &&
        typeof p.longitude === "number" &&
        !Number.isNaN(p.latitude) &&
        !Number.isNaN(p.longitude)
    );
    if (pts.length === 0) return;
    if (pts.length === 1) {
      map.setView([pts[0].latitude!, pts[0].longitude!], 14, {
        animate: true,
      });
      return;
    }
    const bounds = L.latLngBounds(
      pts.map((p) => [p.latitude!, p.longitude!] as [number, number])
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
  }, [places, map]);

  // Recenter on selected place when it changes (after initial mount).
  React.useEffect(() => {
    if (!selectedId) return;
    const p = places.find((x) => x.id === selectedId);
    if (
      !p ||
      typeof p.latitude !== "number" ||
      typeof p.longitude !== "number"
    )
      return;
    map.flyTo([p.latitude, p.longitude], Math.max(map.getZoom(), 13), {
      duration: 0.8,
    });
  }, [selectedId, places, map]);

  return null;
}

/** Recenter button top-right of the map. */
function RecenterButton({
  places,
  selectedId,
}: {
  places: Place[];
  selectedId?: string;
}) {
  const map = useMap();
  const handle = () => {
    const pts = places.filter(
      (p) =>
        typeof p.latitude === "number" &&
        typeof p.longitude === "number" &&
        !Number.isNaN(p.latitude) &&
        !Number.isNaN(p.longitude)
    );
    if (pts.length === 0) return;
    if (selectedId) {
      const p = places.find((x) => x.id === selectedId);
      if (p && typeof p.latitude === "number" && typeof p.longitude === "number") {
        map.flyTo([p.latitude, p.longitude], Math.max(map.getZoom(), 13), {
          duration: 0.6,
        });
        return;
      }
    }
    if (pts.length === 1) {
      map.setView([pts[0].latitude!, pts[0].longitude!], 14);
      return;
    }
    const bounds = L.latLngBounds(
      pts.map((p) => [p.latitude!, p.longitude!] as [number, number])
    );
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
  };
  return (
    <button
      type="button"
      onClick={handle}
      className="leaflet-bar leaflet-control absolute right-3 top-3 z-[1000] flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
      aria-label="Recenter map to fit all places"
      title="Recenter map"
    >
      <LocateFixed className="size-3.5" aria-hidden="true" />
      Recenter
    </button>
  );
}

/** Open the popup of the currently selected marker when selectedId changes. */
function AutoOpenPopup({
  selectedId,
  markerRefs,
}: {
  selectedId?: string;
  markerRefs: React.MutableRefObject<Record<string, L.Marker>>;
}) {
  React.useEffect(() => {
    if (!selectedId) return;
    // Wait a tick so flyTo has a chance to start; Leaflet can open the popup
    // even while animating.
    const t = setTimeout(() => {
      const m = markerRefs.current[selectedId];
      if (m) m.openPopup();
    }, 350);
    return () => clearTimeout(t);
  }, [selectedId, markerRefs]);
  return null;
}

/** Inline keyframe for the selected marker pulse. */
const PULSE_STYLE = `
@keyframes diriya-pulse {
  0% { transform: scale(0.6); opacity: 0.9; }
  100% { transform: scale(1.6); opacity: 0; }
}
.diriya-marker { background: transparent !important; border: 0 !important; }
.leaflet-popup-content-wrapper { border-radius: 12px; }
`;

export function PlaceMap({ places, onSelectPlace, selectedId }: PlaceMapProps) {
  const validPlaces = React.useMemo(
    () =>
      places.filter(
        (p) =>
          typeof p.latitude === "number" &&
          typeof p.longitude === "number" &&
          !Number.isNaN(p.latitude) &&
          !Number.isNaN(p.longitude)
      ),
    [places]
  );

  const markerRefs = React.useRef<Record<string, L.Marker>>({});

  const initialCenter: [number, number] =
    validPlaces.length > 0
      ? [validPlaces[0].latitude!, validPlaces[0].longitude!]
      : [-36.8526, 174.7635]; // fallback: Auckland
  const initialZoom = validPlaces.length > 1 ? 6 : 13;

  return (
    <div className="relative h-[60vh] md:h-[70vh] w-full overflow-hidden rounded-xl border">
      <style>{PULSE_STYLE}</style>

      {validPlaces.length === 0 ? (
        <div className="absolute inset-0 z-[1100] flex items-center justify-center bg-background/95 p-6 text-center">
          <div className="space-y-2">
            <span
              aria-hidden="true"
              className="mx-auto inline-flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground"
            >
              <MapPin className="size-6" />
            </span>
            <p className="text-sm font-medium">No mappable places</p>
            <p className="mx-auto max-w-xs text-xs text-muted-foreground">
              Places without coordinates are hidden. Scrape or load demo data
              to populate the map.
            </p>
          </div>
        </div>
      ) : null}

      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        scrollWheelZoom
        className="h-full w-full"
        attributionControl
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains="abcd"
          maxZoom={20}
        />

        <FitBounds places={places} selectedId={selectedId} />
        <RecenterButton places={places} selectedId={selectedId} />
        <AutoOpenPopup selectedId={selectedId} markerRefs={markerRefs} />

        {validPlaces.map((p) => {
          const isSelected = p.id === selectedId;
          const rating = typeof p.rating === "number" ? p.rating.toFixed(1) : null;
          const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            `${p.latitude},${p.longitude}`
          )}`;
          return (
            <Marker
              key={p.id}
              position={[p.latitude!, p.longitude!]}
              icon={isSelected ? SELECTED_ICON : DEFAULT_ICON}
              zIndexOffset={isSelected ? 1000 : 0}
              ref={(m) => {
                if (m) markerRefs.current[p.id] = m;
                else delete markerRefs.current[p.id];
              }}
            >
              <Popup>
                <div className="min-w-[200px] max-w-[260px] space-y-1.5">
                  <p className="text-sm font-semibold leading-tight">
                    {p.title}
                  </p>
                  {p.city || p.region ? (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3" aria-hidden="true" />
                      {[p.city, p.region].filter(Boolean).join(", ")}
                    </p>
                  ) : null}
                  {rating ? (
                    <p className="flex items-center gap-1 text-xs">
                      <Star
                        className="size-3 fill-chart-5 text-chart-5"
                        aria-hidden="true"
                      />
                      <span className="font-semibold tabular-nums">{rating}</span>
                      {typeof p.reviewsCount === "number" &&
                      p.reviewsCount > 0 ? (
                        <span className="text-muted-foreground">
                          ({p.reviewsCount.toLocaleString()})
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                  {p.address ? (
                    <p className="text-xs text-muted-foreground">{p.address}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {onSelectPlace ? (
                      <button
                        type="button"
                        onClick={() => onSelectPlace(p)}
                        className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        <Info className="size-3" aria-hidden="true" />
                        Details
                      </button>
                    ) : null}
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      <Navigation className="size-3" aria-hidden="true" />
                      Directions
                    </a>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Legend overlay */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[1000] rounded-md border border-border bg-card/95 px-3 py-2 text-xs shadow-sm backdrop-blur">
        <div className="mb-1 font-semibold text-foreground">Legend</div>
        <ul className="space-y-1">
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-3 rounded-full bg-gradient-to-br from-primary to-chart-2"
            />
            Place
          </li>
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-3 rounded-full bg-gradient-to-br from-chart-5 to-primary ring-2 ring-chart-5/30"
            />
            Selected
          </li>
        </ul>
      </div>
    </div>
  );
}

export default PlaceMap;
