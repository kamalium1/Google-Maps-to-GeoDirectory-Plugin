'use client';

import React, { useEffect, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Loader2 } from 'lucide-react';
import type { ApifyPlaceResult } from '@/lib/types';

// ============================================================
// Props
// ============================================================
interface MosqueMapProps {
  places: ApifyPlaceResult[];
}

// ============================================================
// Custom green mosque marker SVG as data URI
// ============================================================
function createMosqueIcon(isClosed: boolean) {
  const color = isClosed ? '#b91c1c' : '#059669'; // emerald-600 or red-700
  const shadowColor = isClosed ? 'rgba(185,28,28,0.3)' : 'rgba(5,150,105,0.3)';

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46">
      <defs>
        <filter id="shadow" x="-20%" y="-10%" width="140%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="${shadowColor}" flood-opacity="0.6"/>
        </filter>
      </defs>
      <path d="M18 2C12 2 7 7 7 13c0 8 11 26 11 26s11-18 11-26c0-6-5-11-11-11z" fill="${color}" filter="url(#shadow)"/>
      <path d="M18 6c-3.5 0-7 3-7 7 0 5.5 7 18 7 18s7-12.5 7-18c0-4-3.5-7-7-7z" fill="white" opacity="0.25"/>
      <g transform="translate(18,12) scale(0.55)" fill="white" stroke="white" stroke-width="0.5">
        <path d="M0-7c-2 0-4 2-4 4v0.5c-1.5 0.8-2.2 2.2-2.2 3.8h1.5v5.2H-6v0.8h12v-0.8h-1.3V1.8h1.5c0-1.6-0.7-3-2.2-3.8V-3c0-2-2-4-4-4z" fill="white" stroke="none"/>
        <line x1="0" y1="-7" x2="0" y2="-4.5" stroke="white" stroke-width="1.2"/>
        <line x1="-2" y1="-5" x2="2" y2="-5" stroke="white" stroke-width="0.8"/>
      </g>
    </svg>`;

  return `data:image/svg+xml;base64,${typeof window !== 'undefined' ? btoa(unescape(encodeURIComponent(svg))) : ''}`;
}

// ============================================================
// Map Component (client-only, loaded dynamically)
// ============================================================
function MapInner({ places }: MosqueMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const LRef = useRef<typeof import('leaflet') | null>(null);

  // Load Leaflet dynamically
  useEffect(() => {
    let cancelled = false;

    async function loadLeaflet() {
      const L = await import('leaflet');
      await import('leaflet/dist/leaflet.css');
      if (!cancelled) {
        LRef.current = L;
        setMapReady(true);
      }
    }

    loadLeaflet();
    return () => { cancelled = true; };
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mapReady || !mapRef.current || !LRef.current || leafletMapRef.current) return;

    const L = LRef.current;

    // Fix default icon path issue in webpack/bundlers
    delete (L.Icon.Default.prototype as Record<string, unknown>)._getIconUrl;

    const map = L.map(mapRef.current, {
      center: [-40.9, 174.9],
      zoom: 5,
      scrollWheelZoom: true,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    leafletMapRef.current = map;

    // Invalidate size after mount to ensure tiles load correctly
    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      map.remove();
      leafletMapRef.current = null;
    };
  }, [mapReady]);

  // Update markers when places change
  const updateMarkers = useCallback(() => {
    const L = LRef.current;
    const map = leafletMapRef.current;
    if (!L || !map) return;

    // Remove existing markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const validPlaces = places.filter(
      (p) => p.location?.lat != null && p.location?.lng != null
    );

    validPlaces.forEach((place) => {
      const isClosed = place.permanentlyClosed || place.temporarilyClosed;
      const iconDataUri = createMosqueIcon(isClosed);

      const icon = L.divIcon({
        className: 'custom-mosque-marker',
        html: `<img src="${iconDataUri}" style="width:30px;height:40px;margin-left:-15px;margin-top:-40px;" alt="Mosque marker" />`,
        iconSize: [30, 40],
        iconAnchor: [15, 40],
        popupAnchor: [0, -42],
      });

      const marker = L.marker(
        [place.location.lat, place.location.lng],
        { icon }
      ).addTo(map);

      // Build popup content
      const ratingHtml = place.totalScore != null
        ? `<div style="display:flex;align-items:center;gap:4px;margin:4px 0;">
             <span style="color:#f59e0b;font-size:14px;">★</span>
             <span style="font-weight:600;">${place.totalScore.toFixed(1)}</span>
             ${place.reviewsCount != null ? `<span style="color:#6b7280;font-size:12px;">(${place.reviewsCount} reviews)</span>` : ''}
           </div>`
        : '';

      const phoneHtml = place.phones?.length
        ? `<div style="display:flex;align-items:center;gap:4px;margin:2px 0;font-size:13px;">
             <span>📞</span>
             <span>${place.phones[0]}</span>
           </div>`
        : '';

      const addressHtml = place.address
        ? `<div style="font-size:12px;color:#6b7280;margin:2px 0;">📍 ${place.address}</div>`
        : '';

      const closedHtml = place.permanentlyClosed
        ? `<div style="background:#fef2f2;color:#b91c1c;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;display:inline-block;margin-top:4px;">PERMANENTLY CLOSED</div>`
        : place.temporarilyClosed
          ? `<div style="background:#fffbeb;color:#b45309;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;display:inline-block;margin-top:4px;">TEMPORARILY CLOSED</div>`
          : '';

      const mapsLink = place.url
        ? `<a href="${place.url}" target="_blank" rel="noopener noreferrer"
             style="display:inline-flex;align-items:center;gap:4px;color:#059669;font-size:12px;font-weight:600;margin-top:6px;text-decoration:none;">
             View on Google Maps ↗
           </a>`
        : '';

      const popupContent = `
        <div style="min-width:200px;max-width:280px;font-family:system-ui,-apple-system,sans-serif;">
          <div style="font-weight:700;font-size:14px;color:#064e3b;line-height:1.3;margin-bottom:2px;">${place.title}</div>
          ${addressHtml}
          ${ratingHtml}
          ${phoneHtml}
          ${closedHtml}
          ${mapsLink}
        </div>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 300,
        className: 'mosque-popup',
      });

      markersRef.current.push(marker);
    });

    // Fit bounds if we have places
    if (validPlaces.length > 0) {
      const bounds = L.latLngBounds(
        validPlaces.map((p) => [p.location.lat, p.location.lng] as [number, number])
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
  }, [places]);

  useEffect(() => {
    if (mapReady && leafletMapRef.current) {
      updateMarkers();
    }
  }, [mapReady, places, updateMarkers]);

  // Handle resize
  useEffect(() => {
    if (!leafletMapRef.current) return;

    const handleResize = () => {
      leafletMapRef.current?.invalidateSize();
    };

    window.addEventListener('resize', handleResize);
    // Also invalidate after a short delay for initial render
    const timer = setTimeout(handleResize, 200);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, [mapReady]);

  return (
    <div
      ref={mapRef}
      className="w-full h-full rounded-b-lg"
      style={{ minHeight: '350px' }}
    />
  );
}

// ============================================================
// Main exported component with loading state
// ============================================================
// Helper to detect client-side rendering (avoids SSR hydration mismatch)
const emptySubscribe = () => () => {};
function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function MosqueMap({ places }: MosqueMapProps) {
  const mounted = useIsMounted();

  const validPlacesCount = places.filter(
    (p) => p.location?.lat != null && p.location?.lng != null
  ).length;

  return (
    <Card className="border-emerald-200/40 shadow-sm overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-100">
              <MapPin className="w-4 h-4 text-emerald-700" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold text-emerald-900">
                Interactive Map
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {validPlacesCount} location{validPlacesCount !== 1 ? 's' : ''} mapped
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              Open
            </span>
            <span className="flex items-center gap-1 text-xs text-red-700 bg-red-50 px-2 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
              Closed
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="relative w-full" style={{ height: '500px', maxHeight: '500px' }}>
          {!mounted && (
            <div className="absolute inset-0 flex items-center justify-center bg-emerald-50/50 rounded-b-lg z-10">
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                <span className="text-sm text-emerald-700">Loading map...</span>
              </div>
            </div>
          )}
          {mounted && <MapInner places={places} />}
        </div>
      </CardContent>

      {/* Custom styles for Leaflet overrides */}
      <style jsx global>{`
        .custom-mosque-marker {
          background: none !important;
          border: none !important;
        }

        .mosque-popup .leaflet-popup-content-wrapper {
          border-radius: 10px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
          padding: 0;
        }

        .mosque-popup .leaflet-popup-content {
          margin: 10px 14px;
          line-height: 1.4;
        }

        .mosque-popup .leaflet-popup-tip {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
        }

        .leaflet-control-zoom a {
          background-color: #ecfdf5 !important;
          color: #064e3b !important;
          border-color: #d1fae5 !important;
        }

        .leaflet-control-zoom a:hover {
          background-color: #d1fae5 !important;
        }

        .leaflet-control-attribution {
          font-size: 10px !important;
          background: rgba(255, 255, 255, 0.8) !important;
          padding: 2px 6px !important;
        }
      `}</style>
    </Card>
  );
}
