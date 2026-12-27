import React, { useEffect, useState } from 'react';
import { ImageOff, Loader2, ZoomIn } from 'lucide-react';

export interface ScannerResultRowProps {
  /** Left side (70% or 75% width): extracted details */
  children: React.ReactNode;
  /** Right side (30% or 25% width): matching real-world reference photograph */
  imageSrc?: string;
  imageAlt: string;
  imageLoading?: boolean;
  /** Optional short label directly below the thumbnail */
  imageBadge?: string;
  imageCaption?: string;
  imageUnavailableText?: string;
  imageHref?: string;
  /** Tap thumbnail to enlarge in modal */
  onImageClick?: () => void;
  /** Exact column ratio: Prescription Scanner uses 70_30 */
  gridRatio?: '70_30' | '75_25';
  /** Visual accent color for the left vertical bar (defaults to clinical teal) */
  accentTone?: 'teal' | 'amber' | 'red';
  rowHighlightClass?: string;
  onRowClick?: () => void;
  selected?: boolean;
}

/**
 * Reusable row shared by both Prescription Scanner (70/30) and Medical Report Scanner (75/25).
 * Enforces strict CSS Grid side-by-side alignment — never separates images into a bottom gallery.
 */
export const ScannerResultRow: React.FC<ScannerResultRowProps> = ({
  children,
  imageSrc,
  imageAlt,
  imageLoading = false,
  imageBadge,
  imageCaption,
  imageUnavailableText = 'Image unavailable',
  imageHref,
  onImageClick,
  gridRatio = '75_25',
  accentTone = 'teal',
  rowHighlightClass = 'bg-white',
  onRowClick,
  selected = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageSrc]);

  const barClass =
    accentTone === 'red'
      ? 'bg-red-600'
      : accentTone === 'amber'
        ? 'bg-amber-500'
        : 'bg-[#008B89]';

  const showImg = Boolean(imageSrc) && !imgFailed && !imageLoading;
  const gridTemplateColumns =
    gridRatio === '70_30' ? 'minmax(0, 7fr) minmax(0, 3fr)' : 'minmax(0, 3fr) minmax(0, 1fr)';

  const thumbnailContent = imageLoading ? (
    <div className="w-full h-24 sm:h-28 rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] flex items-center justify-center gap-1.5 text-[10.5px] text-[#4C6771]">
      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#008B89]" />
      <span className="hidden sm:inline">Matching…</span>
    </div>
  ) : showImg ? (
    <div className="relative w-full h-24 sm:h-28 rounded-xl bg-white border border-[#DCEBF0] overflow-hidden flex items-center justify-center p-1 group">
      <img
        src={imageSrc}
        alt={imageAlt}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-contain"
      />
      {onImageClick && (
        <span className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-[#0B2336]/75 text-white flex items-center justify-center opacity-85 group-hover:opacity-100">
          <ZoomIn className="w-3 h-3" />
        </span>
      )}
    </div>
  ) : (
    <div className="w-full h-24 sm:h-28 rounded-xl bg-[#F4F8FA] border border-dashed border-[#CFE4EC] flex flex-col items-center justify-center text-center px-1.5 text-[#647C86]">
      <ImageOff className="w-4 h-4 sm:w-5 sm:h-5 text-[#8FA1A8] mb-1" />
      <span className="text-[9.5px] sm:text-[10px] font-semibold leading-tight">
        {imageUnavailableText}
      </span>
    </div>
  );

  return (
    <div
      onClick={onRowClick}
      className={`border-t border-[#DCEBF0] px-3 sm:px-4 py-3 sm:py-3.5 grid items-start gap-3 sm:gap-4 transition ${rowHighlightClass} ${
        selected ? 'ring-2 ring-inset ring-[#008B89]/60' : ''
      } ${onRowClick ? 'cursor-pointer hover:bg-[#F3FAFD]/70' : ''}`}
      style={{ gridTemplateColumns }}
    >
      {/* LEFT — 70% (Rx) or 75% (Report) extracted details */}
      <div className="min-w-0 flex items-stretch gap-2.5 sm:gap-3">
        <span className={`w-1 rounded-full shrink-0 ${barClass}`} aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">{children}</div>
      </div>

      {/* RIGHT — 30% (Rx) or 25% (Report) aligned reference thumbnail */}
      <div
        className="min-w-0 flex flex-col items-center justify-start gap-1 w-full justify-self-end max-w-[190px]"
        onClick={(e) => {
          if (onImageClick || imageHref) e.stopPropagation();
        }}
      >
        {onImageClick && showImg ? (
          <button
            type="button"
            onClick={onImageClick}
            className="block w-full hover:opacity-95 transition-opacity cursor-zoom-in"
            title="Tap to enlarge product photograph"
          >
            {thumbnailContent}
          </button>
        ) : imageHref && showImg ? (
          <a
            href={imageHref}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full hover:opacity-90 transition-opacity"
            title={imageAlt}
          >
            {thumbnailContent}
          </a>
        ) : (
          thumbnailContent
        )}
        {imageBadge && (
          <span className="text-[9px] sm:text-[9.5px] font-bold text-[#07585E] text-center leading-tight line-clamp-2">
            {imageBadge}
          </span>
        )}
        {imageCaption && (
          <span className="text-[9px] sm:text-[10px] text-[#4C6771] text-center leading-tight line-clamp-2">
            {imageCaption}
          </span>
        )}
      </div>
    </div>
  );
};
