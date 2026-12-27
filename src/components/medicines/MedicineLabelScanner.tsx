import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MED_UI_STRINGS, type MedicalLang } from '../../data/medicalCatalogData';

export interface LiveMedicineSearchHit {
  setid: string;
  title: string;
  manufacturer: string;
  publishedDate: string;
  primaryImageUrl: string | null;
  imageCount: number;
  sourceUrl: string;
  sourceName: string;
}

interface LabelScanResult {
  mode: 'gemini' | 'unavailable';
  clarityStatus: 'clear' | 'uncertain' | 'unreadable';
  rawText: string;
  medicineName: string;
  brandName: string;
  genericName: string;
  strength: string;
  manufacturer: string;
  batchNumber: string;
  expiryDate: string;
  uncertaintyNote: string;
  matches: LiveMedicineSearchHit[];
}

interface MedicineLabelScannerProps {
  lang: MedicalLang;
  onSelectMatch: (hit: LiveMedicineSearchHit) => void;
  onClose: () => void;
}

export const MedicineLabelScanner: React.FC<MedicineLabelScannerProps> = ({
  lang,
  onSelectMatch,
  onClose,
}) => {
  const t = MED_UI_STRINGS[lang];
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LabelScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const runScan = async () => {
    if (!photoDataUrl || !consent) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const resp = await fetch('/api/medicines/scan-label', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: photoDataUrl, consent: true }),
      });
      const data = (await resp.json()) as LabelScanResult;
      setResult(data);
    } catch {
      setError('Unable to scan the label right now. Please try again with a clearer photo or search manually.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-3"
      role="dialog"
      aria-modal="true"
      aria-label={t.scannerTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E8EE] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 px-4 sm:px-5 py-3.5 bg-[#F3FAFD] border-b border-[#D2E8EE] sticky top-0 z-10">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#152C37]">
              {t.scannerTitle}
            </h2>
            <p className="text-xs text-[#4C6771] mt-0.5">{t.scannerSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-white border border-[#D2E8EE] flex items-center justify-center cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4 text-[#152C37]" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{t.scannerNoColorRule}</span>
          </div>

          <div className="rounded-xl bg-[#EAF6FB] border border-[#D2E8EE] px-3 py-2 text-xs text-[#07585E] leading-relaxed">
            <strong>Medicine label &amp; prescription reading:</strong> Upload a clear photo of an original box, bottle, strip, or written prescription. Uncertain or handwritten text is always flagged — confirm every medicine name, strength, dose, and timing with a licensed doctor or pharmacist before use.
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#07585E] cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Take Label Photo</span>
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl bg-white border border-[#008B89]/40 text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Photo</span>
            </button>
            {photoDataUrl && (
              <button
                type="button"
                onClick={() => {
                  setPhotoDataUrl(null);
                  setResult(null);
                  setError(null);
                }}
                className="min-h-[42px] px-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>

          {photoDataUrl && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[#D2E8EE] bg-slate-950/90 p-2 flex items-center justify-center max-h-64 overflow-hidden">
                <img
                  src={photoDataUrl}
                  alt="Captured medicine label preview"
                  className="max-h-60 object-contain rounded"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#152C37] bg-[#F3FAFD] border border-[#D2E8EE] rounded-xl p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-[#008B89] w-4 h-4"
                />
                <span>{t.scannerConsent}</span>
              </label>

              <button
                type="button"
                disabled={!consent || loading}
                onClick={runScan}
                className="w-full min-h-[46px] rounded-xl bg-[#008B89] disabled:bg-slate-300 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:bg-[#07585E] cursor-pointer disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Reading printed label &amp; cross-checking DailyMed…</span>
                  </>
                ) : (
                  <span>{t.scannerReadBtn}</span>
                )}
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-3 pt-1">
              {result.clarityStatus !== 'clear' ? (
                <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{t.scannerClarityWarning}</p>
                    <p className="mt-0.5">{result.uncertaintyNote}</p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-[#E6F6F5] border border-[#008B89]/30 p-3 text-xs text-[#07585E] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
                  <span>{result.uncertaintyNote}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <ExtractedField label="Medicine / Product Name" value={result.medicineName} />
                <ExtractedField label="Brand Name" value={result.brandName} />
                <ExtractedField label="Generic Name" value={result.genericName} />
                <ExtractedField label="Strength / Volume" value={result.strength} />
                <ExtractedField label="Manufacturer" value={result.manufacturer} />
                <ExtractedField label="Batch / Lot Number" value={result.batchNumber} />
                <ExtractedField label="Expiry Date" value={result.expiryDate} />
              </div>

              {result.matches.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#07585E]">
                    Verified NIH DailyMed Matches
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {result.matches.map((hit) => (
                      <button
                        key={hit.setid}
                        type="button"
                        onClick={() => onSelectMatch(hit)}
                        className="text-left rounded-xl border border-[#D2E8EE] bg-[#F8FCFE] hover:bg-[#DFF3F2]/60 p-2.5 flex items-center gap-2.5 cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-lg bg-white border border-[#D2E8EE] shrink-0 flex items-center justify-center overflow-hidden">
                          {hit.primaryImageUrl ? (
                            <img
                              src={hit.primaryImageUrl}
                              alt={hit.title}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[9px] text-slate-400 text-center px-1">N/A</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#152C37] line-clamp-2">{hit.title}</p>
                          <p className="text-[11px] text-[#4C6771] truncate">{hit.manufacturer}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ExtractedField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl bg-[#F8FCFE] border border-[#D2E8EE] px-3 py-2">
    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#07585E]">
      {label}
    </div>
    <div className="text-xs font-bold text-[#152C37] mt-0.5 break-words">
      {value || 'Information unavailable'}
    </div>
  </div>
);
