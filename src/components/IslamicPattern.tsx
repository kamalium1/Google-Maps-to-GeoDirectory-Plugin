'use client';

import React from 'react';

interface IslamicPatternProps {
  className?: string;
}

/**
 * Renders a geometric Islamic 8-pointed star (octagram) pattern as an SVG.
 * Uses emerald/teal colours with subtle opacity for use as a background decoration.
 */
export function IslamicPattern({ className = '' }: IslamicPatternProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* 8-pointed star shape */}
        <polygon
          id="octagram"
          points="100,10 117,56 167,56 127,87 142,133 100,107 58,133 73,87 33,56 83,56"
        />
        {/* Repeating tile pattern */}
        <pattern
          id="islamicTile"
          x="0"
          y="0"
          width="100"
          height="100"
          patternUnits="userSpaceOnUse"
        >
          {/* Central 8-pointed star */}
          <use href="#octagram" x="-50" y="-50" transform="scale(0.45)" />
          <use href="#octagram" x="50" y="-50" transform="scale(0.45)" />
          <use href="#octagram" x="-50" y="50" transform="scale(0.45)" />
          <use href="#octagram" x="50" y="50" transform="scale(0.45)" />
          {/* Connecting diamond shapes between stars */}
          <polygon
            points="50,25 60,50 50,75 40,50"
            fill="none"
            strokeWidth="0.5"
          />
          <polygon
            points="25,50 50,60 75,50 50,40"
            fill="none"
            strokeWidth="0.5"
          />
        </pattern>
      </defs>

      {/* Background fill with tiled pattern */}
      <rect
        width="200"
        height="200"
        fill="url(#islamicTile)"
        className="fill-emerald-600 dark:fill-emerald-400"
        opacity="0.07"
      />

      {/* Decorative border ring */}
      <circle
        cx="100"
        cy="100"
        r="85"
        fill="none"
        className="stroke-emerald-600 dark:stroke-emerald-400"
        strokeWidth="1"
        opacity="0.1"
        strokeDasharray="8 4"
      />

      {/* Inner decorative ring */}
      <circle
        cx="100"
        cy="100"
        r="70"
        fill="none"
        className="stroke-teal-600 dark:stroke-teal-400"
        strokeWidth="0.75"
        opacity="0.08"
        strokeDasharray="4 8"
      />

      {/* Central large 8-pointed star */}
      <use
        href="#octagram"
        x="0"
        y="0"
        transform="translate(100,100) scale(0.75) translate(-100,-100)"
        className="fill-emerald-600 dark:fill-emerald-400"
        opacity="0.06"
      />
      <use
        href="#octagram"
        x="0"
        y="0"
        transform="translate(100,100) scale(0.75) translate(-100,-100)"
        className="stroke-emerald-600 dark:stroke-emerald-400"
        fill="none"
        strokeWidth="1.5"
        opacity="0.1"
      />

      {/* Small corner stars */}
      {[
        { x: 25, y: 25, s: 0.18 },
        { x: 175, y: 25, s: 0.18 },
        { x: 25, y: 175, s: 0.18 },
        { x: 175, y: 175, s: 0.18 },
      ].map((corner, i) => (
        <use
          key={i}
          href="#octagram"
          transform={`translate(${corner.x},${corner.y}) scale(${corner.s}) translate(-100,-100)`}
          className="fill-teal-600 dark:fill-teal-400"
          opacity="0.08"
        />
      ))}
    </svg>
  );
}

/**
 * A simpler repeating arabesque border pattern suitable for card headers or dividers.
 */
export function IslamicBorder({ className = '' }: IslamicPatternProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 20"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id="arabesqueBorder"
          x="0"
          y="0"
          width="40"
          height="20"
          patternUnits="userSpaceOnUse"
        >
          {/* Repeating arch/mihrab shape */}
          <path
            d="M0,20 L0,8 Q10,0 20,8 Q30,0 40,8 L40,20"
            fill="none"
            strokeWidth="1"
            className="stroke-emerald-600 dark:stroke-emerald-400"
            opacity="0.3"
          />
          {/* Small diamond accent */}
          <path
            d="M17,4 L20,1 L23,4 L20,7 Z"
            className="fill-emerald-600 dark:fill-emerald-400"
            opacity="0.2"
          />
        </pattern>
      </defs>
      <rect width="400" height="20" fill="url(#arabesqueBorder)" />
    </svg>
  );
}
