"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  Download,
  MapPinned,
  Radar,
  Sparkles,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { useStore, type TabKey } from "@/lib/store";
import { cn } from "@/lib/utils";

interface TabDef {
  key: TabKey;
  label: string;
  icon: LucideIcon;
  ai?: boolean;
}

const TABS: TabDef[] = [
  { key: "scrape", label: "Scrape", icon: Radar },
  { key: "results", label: "Results", icon: Table2 },
  { key: "dashboard", label: "Dashboard", icon: BarChart3 },
  { key: "map", label: "Map", icon: MapPinned },
  { key: "export", label: "Export", icon: Download },
  { key: "assistant", label: "AI Assistant", icon: Sparkles, ai: true },
];

export function TabsBar() {
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const placesCount = useStore((s) => s.places.length);
  const selectedCount = useStore((s) => s.selectedIds.length);

  return (
    <div className="sticky top-[57px] z-30 -mx-4 mb-4 border-b border-border/60 bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:top-[65px] sm:mx-0 sm:rounded-lg sm:border sm:px-2">
      <div
        className="emerald-scroll flex items-center gap-1 overflow-x-auto py-2"
        role="tablist"
        aria-label="Main sections"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          const counter =
            tab.key === "results"
              ? placesCount
              : tab.key === "map"
                ? placesCount
                : null;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.key}`}
              id={`tab-${tab.key}`}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "relative inline-flex h-11 shrink-0 items-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                isActive
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="active-tab-pill"
                  className="absolute inset-0 -z-10 rounded-md bg-gradient-to-br from-primary to-chart-2 shadow-sm"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}

              <Icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{tab.label}</span>

              {tab.ai && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 inline-flex h-4 items-center rounded bg-background/25 px-1 text-[10px] font-bold leading-none tracking-wide text-primary-foreground/95"
                >
                  AI
                </span>
              )}

              {counter !== null && counter > 0 && (
                <span
                  className={cn(
                    "ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none tabular-nums",
                    isActive
                      ? "bg-background/25 text-primary-foreground"
                      : "bg-primary/15 text-primary"
                  )}
                >
                  {counter}
                </span>
              )}

              {tab.key === "results" && selectedCount > 0 && (
                <span
                  className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-chart-2/20 px-1 text-[10px] font-semibold leading-none text-chart-2"
                  title={`${selectedCount} selected`}
                >
                  {selectedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default TabsBar;
