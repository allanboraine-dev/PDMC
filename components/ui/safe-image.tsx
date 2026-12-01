'use client';

import React, { useState } from 'react';
import { CameraOff, MapPin, Clock } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  incidentType?: string;
  coordinates?: string;
  timestamp?: string;
  aspectClass?: string;
  className?: string;
}

export function SafeImage({
  src,
  alt,
  incidentType = 'FIELD EVIDENCE',
  coordinates,
  timestamp,
  aspectClass = 'aspect-video',
  className = '',
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  const showFallback = !src || hasError;

  return (
    <div
      className={`relative overflow-hidden rounded-lg bg-slate-800 border border-slate-700/80 w-full ${aspectClass} ${className}`}
    >
      {!showFallback ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover block"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-3 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-slate-300">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-semibold tracking-wider uppercase mb-2">
            <CameraOff className="w-3.5 h-3.5" />
            <span>{incidentType}</span>
          </div>
          <p className="text-xs font-medium text-slate-200 text-center line-clamp-1">{alt}</p>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono text-slate-400">
            {coordinates && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-blue-400" />
                {coordinates}
              </span>
            )}
            {timestamp && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-emerald-400" />
                {timestamp}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
