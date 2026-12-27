import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { AssetAttribution } from '../anatomy/assetManifest';

interface AtlasImageProps {
  asset: AssetAttribution;
  className?: string;
  fit?: 'contain' | 'cover';
  objectPosition?: string;
  showAttribution?: boolean;
  mirrorX?: boolean;
  resetKey?: string;
}

/**
 * Resilient local anatomy image renderer.
 * Never substitutes an unrelated organ/region image if loading fails.
 */
export const AtlasImage: React.FC<AtlasImageProps> = ({
  asset,
  className = 'w-full h-full',
  fit = 'contain',
  objectPosition = 'center',
  showAttribution = false,
  mirrorX = false,
  resetKey = '',
}) => {
  const [failed, setFailed] = useState(false);

  // Reset error state whenever the asset or selection changes
  useEffect(() => {
    setFailed(false);
  }, [asset.src, resetKey]);

  const shouldMirror = Boolean(mirrorX || asset.mirrorX);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${asset.title} image unavailable`}
        className={`${className} flex flex-col items-center justify-center gap-1.5 p-3 text-center bg-slate-50 text-slate-600`}
      >
        <ImageOff className="w-5 h-5 text-slate-400" />
        <div className="text-[11px] font-semibold text-slate-800 leading-tight">
          {asset.title}
        </div>
        <div className="text-[10px] leading-tight">
          Image unavailable
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <img
        src={asset.src}
        alt={asset.alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        style={{ objectPosition }}
        className={`w-full h-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${
          shouldMirror ? '-scale-x-100' : ''
        }`}
      />
      {showAttribution && (
        <div className="mt-1 text-[10px] text-slate-500 leading-snug">
          {asset.source} · {asset.license}
        </div>
      )}
    </div>
  );
};
