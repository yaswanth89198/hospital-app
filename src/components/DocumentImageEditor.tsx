import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Contrast,
  Crop,
  Maximize2,
  RotateCcw,
  RotateCw,
  ScanLine,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  FULL_CROP,
  hasEdits,
  isFullCrop,
  type DocumentEditOptions,
  type ImageQualityReport,
} from '../utils/documentImageProcessor';

interface DocumentImageEditorProps {
  originalPreviewUrl: string;
  processedPreviewUrl: string | null;
  fileName: string;
  edits: DocumentEditOptions;
  quality: ImageQualityReport | null;
  isProcessingPreview: boolean;
  onChangeEdits: (next: DocumentEditOptions) => void;
  onRetake: () => void;
  onOpenFullscreen: (url: string) => void;
}

export const DocumentImageEditor: React.FC<DocumentImageEditorProps> = ({
  originalPreviewUrl,
  processedPreviewUrl,
  fileName,
  edits,
  quality,
  isProcessingPreview,
  onChangeEdits,
  onRetake,
  onOpenFullscreen,
}) => {
  const [zoom, setZoom] = useState(1);
  const [showCropControls, setShowCropControls] = useState(false);
  const [viewMode, setViewMode] = useState<'original' | 'processed'>('original');

  const edited = hasEdits(edits);

  useEffect(() => {
    if (edited && processedPreviewUrl) {
      setViewMode('processed');
    } else {
      setViewMode('original');
    }
  }, [edited, processedPreviewUrl]);

  const activeUrl =
    viewMode === 'processed' && processedPreviewUrl ? processedPreviewUrl : originalPreviewUrl;

  const rotate = (delta: 90 | -90) => {
    const nextDeg = (((edits.rotationDeg + delta) % 360) + 360) % 360 as 0 | 90 | 180 | 270;
    onChangeEdits({ ...edits, rotationDeg: nextDeg });
  };

  const applyAutoCrop = () => {
    if (quality?.suggestedCrop) {
      onChangeEdits({ ...edits, crop: quality.suggestedCrop });
      setShowCropControls(true);
    }
  };

  const resetEdits = () => {
    setZoom(1);
    setViewMode('original');
    onChangeEdits({ rotationDeg: 0, crop: FULL_CROP, enhanceContrast: false });
  };

  const topTrim = Math.round(edits.crop.y * 100);
  const leftTrim = Math.round(edits.crop.x * 100);
  const rightTrim = Math.round((1 - (edits.crop.x + edits.crop.w)) * 100);
  const bottomTrim = Math.round((1 - (edits.crop.y + edits.crop.h)) * 100);

  const updateCropTrim = (edge: 'top' | 'bottom' | 'left' | 'right', pct: number) => {
    const safePct = Math.max(0, Math.min(35, pct)) / 100;
    let { x, y, w, h } = edits.crop;
    const right = x + w;
    const bottom = y + h;
    if (edge === 'top') y = Math.min(safePct, bottom - 0.25);
    if (edge === 'left') x = Math.min(safePct, right - 0.25);
    if (edge === 'right') {
      const nextRight = Math.max(x + 0.25, 1 - safePct);
      w = nextRight - x;
    }
    if (edge === 'bottom') {
      const nextBottom = Math.max(y + 0.25, 1 - safePct);
      h = nextBottom - y;
    }
    if (edge === 'top') h = bottom - y;
    if (edge === 'left') w = right - x;
    onChangeEdits({ ...edits, crop: { x, y, w, h } });
  };

  return (
    <div className="rounded-2xl border border-[#CFE4EC] bg-[#F6FBFD] overflow-hidden space-y-2.5 p-3">
      {/* Top Bar: Original vs Enhanced toggle + Quality status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('original')}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer border transition ${
              viewMode === 'original'
                ? 'bg-[#0B2336] text-white border-[#0B2336]'
                : 'bg-white text-[#35515C] border-[#D2E8EE] hover:bg-[#EAF6FB]'
            }`}
          >
            Original photo
          </button>
          {edited && (
            <button
              type="button"
              onClick={() => setViewMode('processed')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer border transition ${
                viewMode === 'processed'
                  ? 'bg-[#008B89] text-white border-[#008B89]'
                  : 'bg-white text-[#07585E] border-[#008B89]/40 hover:bg-[#EAF6FB]'
              }`}
            >
              OCR Copy {isProcessingPreview ? '…' : ''}
            </button>
          )}
        </div>

        {quality && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-bold ${
              quality.overall === 'good'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : quality.overall === 'fair'
                  ? 'bg-amber-50 text-amber-900 border border-amber-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {quality.overall === 'good' ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <AlertTriangle className="w-3 h-3" />
            )}
            <span>
              {quality.width}×{quality.height}px ·{' '}
              {quality.overall === 'good'
                ? 'Clear quality'
                : quality.overall === 'fair'
                  ? 'Check readability'
                  : 'Low quality'}
            </span>
          </span>
        )}
      </div>

      {/* Full-size Preview Canvas */}
      <div className="relative rounded-xl bg-[#0F2430]/95 border border-[#CFE4EC] overflow-auto max-h-[420px] min-h-[220px] flex items-center justify-center p-2">
        <img
          src={activeUrl}
          alt={fileName}
          className="rounded-lg bg-white shadow-md object-contain transition-transform duration-150 origin-center select-none"
          style={{
            width: zoom === 1 ? 'auto' : `${zoom * 100}%`,
            maxWidth: zoom === 1 ? '100%' : 'none',
            maxHeight: zoom === 1 ? '390px' : 'none',
          }}
        />
        <button
          type="button"
          onClick={() => onOpenFullscreen(activeUrl)}
          aria-label="Open full screen preview"
          className="sticky top-2 right-2 ml-auto self-start w-9 h-9 rounded-full bg-white/95 text-[#0B2336] border border-[#CFE4EC] shadow flex items-center justify-center hover:bg-white cursor-pointer shrink-0 -ml-11"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Control Toolbar: Zoom, Rotate, Auto-Boundary, Crop, Contrast Enhance, Retake */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="inline-flex items-center rounded-xl bg-white border border-[#D2E8EE] overflow-hidden">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
            aria-label="Zoom out"
            className="px-2.5 py-2 text-[#152C37] hover:bg-[#EAF6FB] disabled:opacity-40 cursor-pointer"
            disabled={zoom <= 1}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 text-[11px] font-bold text-[#35515C] min-w-[38px] text-center">
            {zoom.toFixed(1)}×
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
            aria-label="Zoom in"
            className="px-2.5 py-2 text-[#152C37] hover:bg-[#EAF6FB] disabled:opacity-40 cursor-pointer"
            disabled={zoom >= 3}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => rotate(-90)}
          className="min-h-[36px] px-2.5 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#EAF6FB] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Left</span>
        </button>

        <button
          type="button"
          onClick={() => rotate(90)}
          className="min-h-[36px] px-2.5 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#EAF6FB] cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>Right</span>
        </button>

        {quality?.suggestedCrop && (
          <button
            type="button"
            onClick={applyAutoCrop}
            className="min-h-[36px] px-2.5 rounded-xl bg-[#E3F5F4] border border-[#008B89]/40 text-[#07585E] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#D0EFED] cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>Auto-detect page</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowCropControls((v) => !v)}
          className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
            showCropControls || !isFullCrop(edits.crop)
              ? 'bg-[#07585E] text-white border-[#07585E]'
              : 'bg-white text-[#152C37] border-[#D2E8EE] hover:bg-[#EAF6FB]'
          }`}
        >
          <Crop className="w-3.5 h-3.5" />
          <span>Crop</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeEdits({ ...edits, enhanceContrast: !edits.enhanceContrast })}
          className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
            edits.enhanceContrast
              ? 'bg-[#008B89] text-white border-[#008B89]'
              : 'bg-white text-[#152C37] border-[#D2E8EE] hover:bg-[#EAF6FB]'
          }`}
        >
          <Contrast className="w-3.5 h-3.5" />
          <span>Enhance contrast</span>
        </button>

        {edited && (
          <button
            type="button"
            onClick={resetEdits}
            className="min-h-[36px] px-2.5 rounded-xl bg-white border border-[#D2E8EE] text-[#4C6771] text-[11px] font-bold hover:bg-[#EAF6FB] cursor-pointer"
          >
            Reset
          </button>
        )}

        <button
          type="button"
          onClick={onRetake}
          className="min-h-[36px] px-2.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-amber-50 cursor-pointer ml-auto"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Retake</span>
        </button>
      </div>

      {/* Crop Sliders (Optional expand) */}
      {showCropControls && (
        <div className="rounded-xl bg-white border border-[#D2E8EE] p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
          <label className="space-y-1">
            <span className="font-bold text-[#35515C] flex justify-between">
              <span>Top trim</span>
              <span>{topTrim}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={35}
              value={topTrim}
              onChange={(e) => updateCropTrim('top', Number(e.target.value))}
              className="w-full accent-[#008B89]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#35515C] flex justify-between">
              <span>Bottom trim</span>
              <span>{bottomTrim}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={35}
              value={bottomTrim}
              onChange={(e) => updateCropTrim('bottom', Number(e.target.value))}
              className="w-full accent-[#008B89]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#35515C] flex justify-between">
              <span>Left trim</span>
              <span>{leftTrim}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={35}
              value={leftTrim}
              onChange={(e) => updateCropTrim('left', Number(e.target.value))}
              className="w-full accent-[#008B89]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#35515C] flex justify-between">
              <span>Right trim</span>
              <span>{rightTrim}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={35}
              value={rightTrim}
              onChange={(e) => updateCropTrim('right', Number(e.target.value))}
              className="w-full accent-[#008B89]"
            />
          </label>
        </div>
      )}

      {/* Quality Feedback & Orientation Hints */}
      {quality && (quality.issues.length > 0 || quality.orientationHint) && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-950 space-y-0.5">
          {quality.orientationHint && <p className="font-semibold">{quality.orientationHint}</p>}
          {quality.issues.map((issue) => (
            <p key={issue}>• {issue}</p>
          ))}
        </div>
      )}

      <p className="text-[10.5px] text-[#5B7580]">
        Your original photo is kept unmodified. Rotate, crop, or contrast adjustments create an enhanced copy solely to improve OCR reading.
      </p>
    </div>
  );
};
