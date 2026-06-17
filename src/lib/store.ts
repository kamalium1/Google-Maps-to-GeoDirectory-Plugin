"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Place, ScrapeConfig, ScrapeJob, JobStatus } from "./types";
import { DEMO_PLACES } from "./demo-data";

export type TabKey =
  | "scrape"
  | "results"
  | "dashboard"
  | "map"
  | "export"
  | "assistant";

interface AppState {
  // working dataset
  places: Place[];
  selectedIds: string[];

  // ui
  activeTab: TabKey;
  viewMode: "table" | "grid";

  // scrape
  config: ScrapeConfig;
  job: ScrapeJob;

  // actions — places
  setPlaces: (places: Place[]) => void;
  addPlaces: (places: Place[]) => void;
  updatePlace: (id: string, patch: Partial<Place>) => void;
  removePlaces: (ids: string[]) => void;
  clearPlaces: () => void;

  // actions — selection
  toggleSelected: (id: string) => void;
  setSelected: (ids: string[]) => void;
  selectAll: (ids: string[]) => void;
  clearSelected: () => void;

  // actions — ui
  setActiveTab: (t: TabKey) => void;
  setViewMode: (m: "table" | "grid") => void;

  // actions — scrape
  setConfig: (patch: Partial<ScrapeConfig>) => void;
  setJob: (patch: Partial<ScrapeJob>) => void;
  setJobStatus: (status: JobStatus, extra?: Partial<ScrapeJob>) => void;

  loadDemo: () => void;
}

const defaultConfig: ScrapeConfig = {
  searchTerms: "mosque, masjid, islamic centre",
  location: "New Zealand",
  country: "New Zealand",
  language: "en",
  maxResults: 100,
  apifyToken: "",
};

const defaultJob: ScrapeJob = {
  id: "",
  status: "idle",
  progress: 0,
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      places: [],
      selectedIds: [],

      activeTab: "scrape",
      viewMode: "table",

      config: defaultConfig,
      job: defaultJob,

      setPlaces: (places) => set({ places }),
      addPlaces: (incoming) =>
        set((s) => ({ places: [...s.places, ...incoming] })),
      updatePlace: (id, patch) =>
        set((s) => ({
          places: s.places.map((p) =>
            p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
          ),
        })),
      removePlaces: (ids) =>
        set((s) => ({
          places: s.places.filter((p) => !ids.includes(p.id)),
          selectedIds: s.selectedIds.filter((id) => !ids.includes(id)),
        })),
      clearPlaces: () => set({ places: [], selectedIds: [] }),

      toggleSelected: (id) =>
        set((s) => ({
          selectedIds: s.selectedIds.includes(id)
            ? s.selectedIds.filter((x) => x !== id)
            : [...s.selectedIds, id],
        })),
      setSelected: (ids) => set({ selectedIds: ids }),
      selectAll: (ids) => set({ selectedIds: ids }),
      clearSelected: () => set({ selectedIds: [] }),

      setActiveTab: (t) => set({ activeTab: t }),
      setViewMode: (m) => set({ viewMode: m }),

      setConfig: (patch) => set((s) => ({ config: { ...s.config, ...patch } })),
      setJob: (patch) => set((s) => ({ job: { ...s.job, ...patch } })),
      setJobStatus: (status, extra) =>
        set((s) => ({ job: { ...s.job, status, ...extra } })),

      loadDemo: () =>
        set({
          places: DEMO_PLACES.map((p) => ({ ...p })),
          selectedIds: [],
          job: {
            id: "demo",
            status: "succeeded",
            progress: 1,
            message: "Loaded demo dataset (32 New Zealand mosques).",
            resultsCount: DEMO_PLACES.length,
          },
        }),
    }),
    {
      name: "gm2gd-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        places: s.places,
        config: s.config,
        viewMode: s.viewMode,
      }),
    }
  )
);
