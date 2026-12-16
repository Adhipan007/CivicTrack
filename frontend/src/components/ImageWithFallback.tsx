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
  const resolvedSrc = resolveAssetUrl(src);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-6 w-6 text-slate-400" aria-hidden="true" />
        <span className="mt-1.5 text-xs font-medium text-slate-500">Photo unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
