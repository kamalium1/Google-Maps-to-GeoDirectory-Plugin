'use client';

import React from 'react';

interface BismillahHeaderProps {
  className?: string;
}

/**
 * A subtle, elegant header that displays "بسم الله الرحمن الرحيم" (Bismillah)
 * in Arabic calligraphy style with an emerald/teal gradient.
 * Includes a decorative line beneath the text.
 * Designed for placement at the top of the config card.
 */
export function BismillahHeader({ className = '' }: BismillahHeaderProps) {
  return (
    <div className={`text-center ${className}`}>
      {/* Arabic calligraphy text with emerald gradient */}
      <p
        className="text-lg sm:text-xl leading-relaxed font-semibold tracking-wide bismillah-gradient"
        style={{ fontFamily: "'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', serif" }}
        dir="rtl"
        lang="ar"
      >
        بسم الله الرحمن الرحيم
      </p>

      {/* Decorative line beneath */}
      <div className="mt-1.5 flex items-center justify-center gap-2">
        <span className="block h-px w-8 bg-gradient-to-r from-transparent to-emerald-500/40" />
        <span className="block h-1 w-1 rotate-45 bg-emerald-500/40" />
        <span className="block h-px w-12 bg-emerald-500/40" />
        <span className="block h-1 w-1 rotate-45 bg-emerald-500/40" />
        <span className="block h-px w-8 bg-gradient-to-l from-transparent to-emerald-500/40" />
      </div>
    </div>
  );
}
