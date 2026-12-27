import React from 'react';
import { AlertTriangle, Eye, X } from 'lucide-react';

export interface EvidenceBoxCoords {
  pageIndex: number;
  ymin: number; // 0..1000
  xmin: number; // 0..1000
  ymax: number; // 0..1000
  xmax: number; // 0..1000
}

interface HandwritingEvidenceViewerProps {
  imageUrl: string;
  medicineName: string;
  rawLineSnippet: string;
  evidenceBox: EvidenceBoxCoords | null;
  needsPharmacistVerification: boolean;
  verificationReason?: string;
  onClose: () => void;
}

export const HandwritingEvidenceViewer: React.FC<HandwritingEvidenceViewerProps> = ({
  imageUrl,
  medicineName,
  rawLineSnippet,
  evidenceBox,
  needsPharmacistVerification,
  verificationReason,
  onClose,
}) => {
  const hasValidBox =
    Boolean(evidenceBox) &&
    evidenceBox!.ymax > evidenceBox!.ymin + 4 &&
    evidenceBox!.xmax > evidenceBox!.xmin + 4;

  const boxStyle = hasValidBox
    ? {
        top: `${(evidenceBox!.ymin / 1000) * 100}%`,
        left: `${(evidenceBox!.xmin / 1000) * 100}%`,
        height: `${((evidenceBox!.ymax - evidenceBox!.ymin) / 1000) * 100}%`,
        width: `${((evidenceBox!.xmax - evidenceBox!.xmin) / 1000) * 100}%`,
      }
    : undefined;

  return (
    <section
      className="rounded-2xl bg-white border-2 border-[#008B89]/50 shadow-sm overflow-hidden"
      aria-label="Handwriting Evidence Viewer"
    >
      <div className="bg-[#E3F5F4] px-4 py-2.5 flex items-center justify-between gap-2 border-b border-[#CFE4EC]">
        <div className="flex items-center gap-2 min-w-0">
          <Eye className="w-4 h-4 text-[#07585E] shrink-0" />
          <span className="text-xs font-extrabold text-[#0B2336] truncate">
            Evidence in Original Prescription · {medicineName}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close evidence viewer"
          className="w-7 h-7 rounded-lg hover:bg-white/80 text-[#35515C] flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 space-y-2.5">
        <div className="relative rounded-xl bg-[#0B1B24]/90 border border-[#CFE4EC] overflow-auto max-h-[360px] flex items-center justify-center p-2">
          <div className="relative inline-block max-w-full">
            <img
              src={imageUrl}
              alt="Original prescription evidence"
              className="block max-h-[330px] w-auto max-w-full rounded bg-white"
            />
            {hasValidBox && boxStyle && (
              <div
                aria-label="Highlighted source area"
                className="absolute border-2 border-amber-400 bg-amber-300/25 rounded-sm shadow-[0_0_0_9999px_rgba(0,0,0,0.22)] pointer-events-none"
                style={boxStyle}
              />
            )}
          </div>
        </div>

        {!hasValidBox && (
          <p className="text-[11px] text-[#4C6771] bg-[#F3FAFD] border border-[#DCEBF0] rounded-lg px-3 py-1.5">
            Exact region coordinates were not available for this line; compare the transcribed text below directly against the original photo above.
          </p>
        )}

        <div className="rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] px-3 py-2 text-xs space-y-1">
          <span className="font-bold text-[#0B2336]">Readable source text:</span>
          <p className="font-mono text-[#152C37] whitespace-pre-wrap break-words">
            {rawLineSnippet || 'Partial line — inspect highlighted region directly.'}
          </p>
        </div>

        {needsPharmacistVerification && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-950 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Pharmacist confirmation required:</strong>{' '}
              {verificationReason ||
                'Part of this handwritten line is uncertain. Never guess an unreadable medicine name or dose.'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
