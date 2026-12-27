import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  AGE_GROUP_LABELS,
  normalizeAgeGroupId,
} from '../anatomy/assetManifest';
import { getStrictAtlasEntry } from '../anatomy/atlasManifest196';
import type { ContourPolygonRegion } from '../anatomy/atlasRegions';
import type { AgeGroupId, BodyModelId } from '../anatomy/structureTabs';
import type { LayerId, ViewSide } from '../anatomy/types';

interface BodyFigureSvgProps {
  side: ViewSide;
  layer: LayerId;
  ageGroup?: AgeGroupId;
  bodyModel?: BodyModelId;
  selectedContourId: string | null;
  zoom: number;
  compact?: boolean;
  onSelectContour: (contour: ContourPolygonRegion) => void;
  onHoverContour?: (contour: ContourPolygonRegion | null) => void;
}

/**
 * Clean full-body anatomy viewer with transparent calibrated SVG polygon contours.
 * - Zero circle/ellipse overlays
 * - Zero visible numbered dots or badges
 * - Zero labels printed across the body
 * - Zero adult-male fallbacks or profile-switch prompts
 * - Preserves exact subject anatomical Left/Right (Front: subject's Right = viewer's left)
 */
export const BodyFigureSvg: React.FC<BodyFigureSvgProps> = ({
  side,
  layer,
  ageGroup = 'young_adult',
  bodyModel = 'male',
  selectedContourId,
  zoom,
  compact = false,
  onSelectContour,
  onHoverContour,
}) => {
  const normalizedAge = normalizeAgeGroupId(ageGroup);
  const entry = getStrictAtlasEntry(normalizedAge, bodyModel, side, layer);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [imgLoadedSrc, setImgLoadedSrc] = useState<string | null>(null);
  const [imgErrorSrc, setImgErrorSrc] = useState<string | null>(null);
  const [contentBox, setContentBox] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const activeSrc = entry.assetPath;

  useEffect(() => {
    setPan({ x: 0, y: 0 });
    setHoveredId(null);
    setContentBox(null);
  }, [activeSrc]);

  const recomputeContentBox = React.useCallback(() => {
    const frame = frameRef.current;
    const img = imgRef.current;
    if (!frame || !img || !img.naturalWidth || !img.naturalHeight) return;
    const fw = frame.clientWidth;
    const fh = frame.clientHeight;
    if (!fw || !fh) return;
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const frameAspect = fw / fh;
    let width = fw;
    let height = fh;
    if (imgAspect > frameAspect) {
      height = fw / imgAspect;
    } else {
      width = fh * imgAspect;
    }
    setContentBox({
      left: (fw - width) / 2,
      top: (fh - height) / 2,
      width,
      height,
    });
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => recomputeContentBox());
    observer.observe(frame);
    return () => observer.disconnect();
  }, [recomputeContentBox, activeSrc]);

  const effectivePan = zoom <= 1.02 ? { x: 0, y: 0 } : pan;
  const isImageLoading = Boolean(
    activeSrc && imgLoadedSrc !== activeSrc && imgErrorSrc !== activeSrc
  );
  const hasImageError = Boolean(activeSrc && imgErrorSrc === activeSrc);

  const onPointerDown = (e: React.PointerEvent) => {
    if (zoom <= 1.02) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: effectivePan.x,
      origY: effectivePan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
    if (dragRef.current.moved) {
      setPan({
        x: Math.max(-180, Math.min(180, dragRef.current.origX + dx)),
        y: Math.max(-220, Math.min(220, dragRef.current.origY + dy)),
      });
    }
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // Honest inline missing status — NEVER substitutes adult male plates or wrong-layer images
  if (!activeSrc || hasImageError) {
    return (
      <div
        className="w-full h-full min-h-[440px] sm:min-h-[580px] flex items-center justify-center p-6 bg-[#FAFBFB]"
        data-testid="atlas-missing-slot"
        data-manifest-key={entry.manifestKey}
      >
        <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-6 space-y-3 text-left shadow-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                Exact atlas plate missing
              </h3>
              <p className="text-xs font-medium text-teal-900">
                {AGE_GROUP_LABELS[normalizedAge]} · {bodyModel === 'male' ? 'Male' : 'Female'} ·{' '}
                {side === 'front' ? 'Front' : 'Back'} · {layer}
              </p>
            </div>
          </div>

          <dl className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-slate-700">Manifest key</dt>
              <dd className="font-mono text-slate-900">{entry.manifestKey}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-slate-700">Clinical review</dt>
              <dd className="text-amber-800 font-medium">Not available / unreviewed</dd>
            </div>
          </dl>

          <p className="text-xs text-slate-600 leading-relaxed">
            {entry.missingReason ||
              'This exact image could not be decoded from disk. No adult reference, mirror flip, or unrelated layer is substituted.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full min-h-[460px] sm:min-h-[600px] flex items-center justify-center p-2 sm:p-4 overflow-hidden select-none bg-[#F7F8F9] ${
        zoom > 1.02 ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={() => {
        dragRef.current.active = false;
        setHoveredId(null);
        onHoverContour?.(null);
      }}
    >
      <div
        className="relative mx-auto w-full h-full flex items-center justify-center transition-transform duration-150 ease-out origin-center"
        style={{
          transform: `translate(${effectivePan.x}px, ${effectivePan.y}px) scale(${zoom})`,
          maxWidth: compact ? '340px' : '540px',
        }}
      >
        <div
          ref={frameRef}
          className="relative w-full h-full min-h-[440px] sm:min-h-[580px] flex items-center justify-center overflow-hidden rounded-xl bg-white"
        >
          {isImageLoading && (
            <div
              className="absolute inset-0 z-10 flex items-center justify-center bg-[#F7F8F9] text-xs font-medium text-slate-600"
              aria-live="polite"
            >
              Loading plate…
            </div>
          )}

          <img
            ref={imgRef}
            key={activeSrc}
            src={activeSrc}
            alt={entry.alt}
            referrerPolicy="no-referrer"
            onLoad={() => {
              setImgLoadedSrc(activeSrc);
              recomputeContentBox();
            }}
            onError={() => {
              setImgErrorSrc(activeSrc);
            }}
            draggable={false}
            className={`w-full h-full max-h-[72vh] object-contain pointer-events-none transition-opacity duration-200 ${
              isImageLoading ? 'opacity-0' : 'opacity-100'
            }`}
          />

          {/* Transparent calibrated SVG polygon contour overlay constrained strictly to rendered image pixels */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute pointer-events-none"
            aria-label="Interactive anatomical region contours"
            style={
              contentBox
                ? {
                    left: `${contentBox.left}px`,
                    top: `${contentBox.top}px`,
                    width: `${contentBox.width}px`,
                    height: `${contentBox.height}px`,
                  }
                : { inset: 0, width: '100%', height: '100%' }
            }
          >
            {entry.regions.map((contour) => {
              const isSelected = selectedContourId === contour.id;
              const isHovered = hoveredId === contour.id;
              return (
                <polygon
                  key={contour.id}
                  points={contour.points}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${contour.label}`}
                  aria-pressed={isSelected}
                  data-region-contour={contour.id}
                  data-anatomical-side={contour.anatomicalSide}
                  fill={
                    isSelected
                      ? 'rgba(0, 139, 137, 0.16)'
                      : isHovered
                        ? 'rgba(0, 139, 137, 0.09)'
                        : 'rgba(0, 0, 0, 0)'
                  }
                  stroke={
                    isSelected
                      ? '#008B89'
                      : isHovered
                        ? 'rgba(0, 139, 137, 0.65)'
                        : 'transparent'
                  }
                  strokeWidth={isSelected ? '0.45' : isHovered ? '0.32' : '0'}
                  vectorEffect="non-scaling-stroke"
                  className="pointer-events-auto cursor-pointer outline-none transition-colors duration-100"
                  onMouseEnter={() => {
                    setHoveredId(contour.id);
                    onHoverContour?.(contour);
                  }}
                  onMouseLeave={() => {
                    setHoveredId((prev) => (prev === contour.id ? null : prev));
                    onHoverContour?.(null);
                  }}
                  onClick={() => {
                    if (dragRef.current.moved) {
                      dragRef.current.moved = false;
                      return;
                    }
                    onSelectContour(contour);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectContour(contour);
                    }
                  }}
                />
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
};
