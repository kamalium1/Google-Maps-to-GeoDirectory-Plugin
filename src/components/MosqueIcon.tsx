'use client';

export function MosqueIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2C10 2 8 4 8 6v1c-2 1-3 3-3 5h2v7H5v1h14v-1h-2v-7h2c0-2-1-4-3-5V6c0-2-2-4-4-4z" />
      <path d="M12 2v3" />
      <path d="M10 5h4" />
      <path d="M10 19v2" />
      <path d="M14 19v2" />
      <circle cx="12" cy="11" r="1.5" />
      <path d="M9 13h6" />
    </svg>
  );
}
