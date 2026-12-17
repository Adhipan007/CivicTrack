import React from 'react';

export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <span className={`group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span className="relative inline-flex shrink-0">
        {/* Soft glow halo */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-[8px] bg-brand-500/30 blur-md opacity-70 transition-opacity duration-300 group-hover:opacity-100"
        />
        <svg
          width="28"
          height="28"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="relative shrink-0 drop-shadow-sm"
        >
          <defs>
            <linearGradient id="ct-brand-grad" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3366F2" />
              <stop offset="55%" stopColor="#1F4BD6" />
              <stop offset="100%" stopColor="#16A06D" />
            </linearGradient>
            <linearGradient id="ct-brand-sheen" x1="2" y1="2" x2="26" y2="14" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Rounded tile */}
          <rect x="2" y="2" width="24" height="24" rx="7" fill="url(#ct-brand-grad)" />
          {/* Top sheen */}
          <rect x="2" y="2" width="24" height="12" rx="7" fill="url(#ct-brand-sheen)" />

          {/* Checkmark */}
          <path
            d="M9 14.5L12.5 18L19.5 10.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Tiny status dot */}
          <circle cx="22" cy="6" r="2" fill="#2FBD86" stroke="#FFFFFF" strokeWidth="1" />
        </svg>
      </span>

      <span className="font-display text-lg font-bold tracking-tight text-ink-900 transition-colors duration-300 group-hover:text-brand-700">
        CivicTrack
      </span>
    </span>
  );
}