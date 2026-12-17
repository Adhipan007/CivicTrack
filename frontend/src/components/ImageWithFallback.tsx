import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { resolveAssetUrl } from '../services/api';

export function ImageWithFallback({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const resolvedSrc = resolveAssetUrl(src);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-ink-50 text-ink-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_40%,rgba(51,102,242,0.08),transparent_70%)]"
        />
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-ink-200 bg-white/70 text-ink-400 shadow-soft">
          <ImageOff className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="relative mt-2 text-xs font-medium text-ink-500">
          Photo unavailable
        </span>
      </div>
    );
  }

  return (
    <span className={`relative inline-block overflow-hidden ${className}`}>
      {/* Loading shimmer behind the image */}
      {!loaded && (
        <span
          aria-hidden="true"
          className="shimmer absolute inset-0 block"
        />
      )}

      <img
        src={resolvedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`relative h-full w-full object-cover transition-all duration-500 ease-out ${
          loaded ? 'scale-100 opacity-100 blur-0' : 'scale-105 opacity-0 blur-md'
        }`}
      />
    </span>
  );
}