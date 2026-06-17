"use client";

import { AppShell } from "@/components/AppShell";
import { TabsBar } from "@/components/TabsBar";
import { ScrapePanel } from "@/components/ScrapePanel";
import { ResultsView } from "@/components/results/ResultsView";
import { StatisticsDashboard } from "@/components/dashboard/StatisticsDashboard";
import { MapView } from "@/components/map/MapView";
import { ExportPanel } from "@/components/export/ExportPanel";
import { AIAssistantTab } from "@/components/assistant/AIAssistantTab";
import { useStore } from "@/lib/store";
import { AnimatePresence, motion } from "framer-motion";

export default function Home() {
  const activeTab = useStore((s) => s.activeTab);

  return (
    <AppShell>
      <TabsBar />

      <section
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        className="min-h-[50vh]"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            {activeTab === "scrape" && <ScrapePanel />}
            {activeTab === "results" && <ResultsView />}
            {activeTab === "dashboard" && <StatisticsDashboard />}
            {activeTab === "map" && <MapView />}
            {activeTab === "export" && <ExportPanel />}
            {activeTab === "assistant" && <AIAssistantTab />}
          </motion.div>
        </AnimatePresence>
      </section>
    </AppShell>
  );
}
