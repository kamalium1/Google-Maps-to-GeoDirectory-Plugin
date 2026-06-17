"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Emerald gradient logo mark — a stylised mosque dome + crescent. */
function LogoMark() {
  const gid = React.useId();
  const safe = gid.replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      viewBox="0 0 48 48"
      className="size-10 shrink-0"
      role="img"
      aria-label="Diriya logo"
    >
      <defs>
        <linearGradient id={`emerald-${safe}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="oklch(0.72 0.16 162)" />
          <stop offset="55%" stopColor="oklch(0.6 0.14 162)" />
          <stop offset="100%" stopColor="oklch(0.55 0.11 190)" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="12"
        fill={`url(#emerald-${safe})`}
      />
      {/* Crescent moon */}
      <path
        d="M33 12 a8 8 0 1 0 0 16 a6.4 6.4 0 1 1 0 -16 z"
        fill="white"
        opacity="0.95"
      />
      {/* Dome */}
      <path
        d="M16 32 C16 23 22 19 24 19 C26 19 32 23 32 32 Z"
        fill="white"
        opacity="0.95"
      />
      {/* Finial */}
      <circle cx="24" cy="15" r="1.6" fill="white" />
      <rect x="23.4" y="15" width="1.2" height="3" fill="white" />
      {/* Base / archway */}
      <rect x="14" y="32" width="20" height="3" rx="1" fill="white" opacity="0.95" />
      <path
        d="M21 35 v6 a3 3 0 0 0 6 0 v-6 z"
        fill="white"
        opacity="0.85"
      />
    </svg>
  );
}

export function AppHeader() {
  const placesCount = useStore((s) => s.places.length);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-3">
          <LogoMark />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
              <span className="text-gradient">Diriya</span>
            </h1>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <span>Google Maps</span>
              <span aria-hidden="true" className="text-primary/70">→</span>
              <span>GeoDirectory</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="secondary"
            className="gap-1.5 px-2.5 py-1 text-xs font-medium"
            aria-live="polite"
            title="Places currently loaded in the working dataset"
          >
            <MapPin className="size-3.5 text-primary" aria-hidden="true" />
            <span className="tabular-nums">{placesCount}</span>
            <span className="hidden text-muted-foreground sm:inline">
              {placesCount === 1 ? "place" : "places"}
            </span>
          </Badge>
          <ThemeToggle />
        </div>
      </motion.div>

      {/* Thin animated gradient underline */}
      <div className="relative h-[2px] w-full overflow-hidden bg-transparent">
        <motion.div
          className={cn(
            "absolute inset-y-0 -left-1/3 w-1/3",
            "bg-gradient-to-r from-transparent via-primary to-chart-2"
          )}
          animate={{ x: ["0%", "300%"] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
    </header>
  );
}

export default AppHeader;
