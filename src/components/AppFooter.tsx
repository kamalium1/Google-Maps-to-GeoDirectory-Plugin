import * as React from "react";
import { Github } from "lucide-react";
import { cn } from "@/lib/utils";

/** A small emerald dotted pattern (decorative, center of footer). */
function DotPattern() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden h-6 w-40 items-center justify-center md:flex"
    >
      <svg viewBox="0 0 160 24" className="h-full w-full text-primary">
        {Array.from({ length: 20 }).map((_, i) => {
          const x = 4 + (i % 10) * 16;
          const y = 4 + Math.floor(i / 10) * 16;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={1.6}
              fill="currentColor"
              opacity={0.45 - Math.abs(i - 9.5) * 0.025}
            />
          );
        })}
      </svg>
    </div>
  );
}

interface AppFooterProps {
  className?: string;
}

/**
 * Sticky footer. The orchestrator places it inside a
 * `min-h-screen flex flex-col` wrapper; we add `mt-auto` here.
 */
export function AppFooter({ className }: AppFooterProps) {
  return (
    <footer
      className={cn(
        "mt-auto w-full border-t border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        className
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-foreground">Diriya</span>
          <span aria-hidden="true">•</span>
          <span>Built with Next.js 16 + AI</span>
        </div>

        <DotPattern />

        <nav
          aria-label="Footer links"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
        >
          <span className="rounded-md border border-border/60 px-1.5 py-0.5">
            MIT
          </span>
          <a
            href="https://apify.com/compass/crawler-google-places"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-primary"
          >
            Apify
          </a>
          <span aria-hidden="true" className="opacity-40">·</span>
          <a
            href="https://geodirectory.com"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-primary"
          >
            GeoDirectory
          </a>
          <span aria-hidden="true" className="opacity-40">·</span>
          <a
            href="https://github.com/kamalium1/Google-Maps-to-GeoDirectory-Plugin"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-primary"
            aria-label="GitHub repository"
          >
            <Github className="size-3.5" aria-hidden="true" />
            <span className="sr-only">GitHub</span>
          </a>
        </nav>
      </div>
    </footer>
  );
}

export default AppFooter;
