"use client";

import * as React from "react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

interface AppShellProps {
  children: React.ReactNode;
}

/**
 * Root layout shell: sticky header, flexible main, sticky footer.
 * A faint `islamic-pattern` layer sits absolutely behind the main content.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <AppHeader />
      <main
        className="relative flex-1"
        // The decorative layer is positioned absolutely below.
      >
        {/* Faint geometric background behind main content */}
        <div
          aria-hidden="true"
          className="islamic-pattern pointer-events-none absolute inset-0 -z-10 opacity-60"
        />
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </div>
      </main>
      <AppFooter />
    </div>
  );
}

export default AppShell;
