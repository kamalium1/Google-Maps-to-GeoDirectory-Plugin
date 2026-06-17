"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface IslamicPatternProps {
  className?: string;
  /** Height of the band. Defaults to "h-24". */
  heightClass?: string;
}

/**
 * Decorative full-width band rendered as an 8-pointed star (Khatam)
 * geometric pattern using an inline SVG <pattern>. Strokes use
 * currentColor / var(--primary) at low opacity.
 */
export function IslamicPattern({
  className,
  heightClass = "h-24",
}: IslamicPatternProps) {
  const id = React.useId();
  const patternId = `khatam-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden text-primary",
        heightClass,
        className
      )}
      aria-hidden="true"
    >
      <motion.svg
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <pattern
            id={patternId}
            x="0"
            y="0"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
            patternTransform="scale(1)"
          >
            {/* Two overlapping squares rotated 45deg form the 8-pointed star (Khatam). */}
            <g
              stroke="currentColor"
              strokeWidth="1.2"
              fill="none"
              opacity="0.55"
            >
              <rect x="16" y="16" width="32" height="32" rx="2" />
              <rect
                x="16"
                y="16"
                width="32"
                height="32"
                rx="2"
                transform="rotate(45 32 32)"
              />
              <circle cx="32" cy="32" r="6" />
              <circle cx="32" cy="0" r="2.5" />
              <circle cx="32" cy="64" r="2.5" />
              <circle cx="0" cy="32" r="2.5" />
              <circle cx="64" cy="32" r="2.5" />
            </g>
          </pattern>
          <linearGradient id={`${patternId}-fade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--background)" stopOpacity="0.1" />
            <stop offset="50%" stopColor="var(--background)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--background)" stopOpacity="0.6" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        <rect
          width="100%"
          height="100%"
          fill={`url(#${patternId}-fade)`}
        />
      </motion.svg>
    </div>
  );
}

export default IslamicPattern;
