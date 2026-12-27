import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Camera,
  CheckCircle2,
  Loader2,
  PackageCheck,
  ShieldAlert,
  Upload,
} from 'lucide-react';

interface RxCompareItem {
  medicineName: string;
  brandName: string;
  genericName: string;
  composition: string;
  strength: string;
  dosageForm: string;
}

interface PackageComparisonRow {
  rxMedicineName: string;
  overall: 'match' | 'mismatch' | 'review';
  brandMatch: 'match' | 'mismatch' | 'unknown';
  activeIngredientMatch: 'match' | 'mismatch' | 'unknown';
  strengthMatch: 'match' | 'mismatch' | 'unknown';
  dosageFormMatch: 'match' | 'mismatch' | 'unknown';
}

interface PackageVerifyResponse {
  packageInfo: {
    brandName: string;
    genericName: string;
    composition: string;
    strength: string;
    dosageForm: string;
    manufacturer: string;
    expiryDate: string;
    expiryStatus: 'ok' | 'expired' | 'unknown';
    manufacturingDate: string;
    batchNumber: string;
    printedBarcodeText: string;
    imageQuality: string;
    rawPackageText: string;
    notes: string;
  };
  comparisons: PackageComparisonRow[];
  authenticityNotice: string;
}

interface PackageVerifierCardProps {
  consentChecked: boolean;
  rxItems: RxCompareItem[];
}

async function decodeLocalBarcode(file: File): Promise<string[]> {
  try {
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => {
          detect: (src: ImageBitmap | HTMLImageElement) => Promise<Array<{ rawValue?: string; format?: string }>>;
        };
      }
    ).BarcodeDetector;
    if (!DetectorCtor) return [];
    const detector = new DetectorCtor();
    const bitmap = await createImageBitmap(file);
    const results = await detector.detect(bitmap);
    bitmap.close?.();
    return results
      .map((r) => (r.rawValue ? `${r.format || 'barcode'}: ${r.rawValue}` : ''))
      .filter(Boolean);
  } catch {
    return [];
  }
}

function statusPill(val: 'match' | 'mismatch' | 'unknown' | 'review') {
  if (val === 'match') {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (val === 'mismatch') {
    return 'bg-red-50 text-red-800 border-red-200';
  }
  return 'bg-amber-50 text-amber-900 border-amber-200';
}

export const PackageVerifierCard: React.FC<PackageVerifierCardProps> = ({
  consentChecked,
  rxItems,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localBarcodes, setLocalBarcodes] = useState<string[]>([]);
  const [data, setData] = useState<PackageVerifyResponse | null>(null);

  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePackageFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setData(null);
    setLocalBarcodes([]);

    if (!consentChecked) {
      setError('Please tick the document processing consent box above before scanning medicine packaging.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    setLoading(true);

    try {
      // 1. Real in-browser BarcodeDetector decoding (distinct from database verification!)
      const decoded = await decodeLocalBarcode(file);
      setLocalBarcodes(decoded);

      // 2. Server-side packaging OCR & comparison against prescription
      const fd = new FormData();
      fd.append('consent', 'true');
      fd.append('files', file, file.name);
      fd.append('rxItemsJson', JSON.stringify(rxItems));

      const resp = await fetch('/api/prescriptions/verify-package', {
        method: 'POST',
        body: fd,
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(json?.error || `Package scan failed (HTTP ${resp.status}).`);
        return;
      }
      setData(json as PackageVerifyResponse);
    } catch {
      setError('Network error while scanning medicine packaging.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white border border-[#CFE4EC] shadow-xs overflow-hidden">
      <div className="bg-[#EEF7FA] px-4 py-3 border-b border-[#DCEBF0] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-[#008B89]" />
          <div>
            <h2 className="text-xs sm:text-sm font-extrabold text-[#0B2336]">
              Medicine Package, Expiry &amp; Barcode Verification
            </h2>
            <p className="text-[10.5px] text-[#4C6771]">
              Compare a box, blister strip, vial, or bottle against this prescription. Never approves substitution.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => camRef.current?.click()}
            disabled={loading}
            className="min-h-[36px] px-3 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Scan Package</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={loading}
            className="min-h-[36px] px-3 rounded-xl bg-white border border-[#CFE4EC] text-[#07585E] text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-[#F3FAFD] cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload</span>
          </button>
        </div>
      </div>

      <input
        ref={camRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handlePackageFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          void handlePackageFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div className="p-4 space-y-3">
        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#07585E] font-semibold">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Reading package label, expiry date, batch number, and barcode…</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {(previewUrl || data) && (
          <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3 items-start">
            {previewUrl && (
              <div className="rounded-xl border border-[#DCEBF0] bg-[#F8FCFE] p-1.5 h-32 flex items-center justify-center">
                <img src={previewUrl} alt="Scanned medicine package" className="max-h-full max-w-full object-contain rounded" />
              </div>
            )}

            <div className="space-y-2.5 text-xs min-w-0">
              {localBarcodes.length > 0 && (
                <div className="rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-3 py-2 space-y-0.5">
                  <p className="font-bold text-[#0B2336] inline-flex items-center gap-1.5">
                    <Barcode className="w-3.5 h-3.5 text-[#008B89]" />
                    <span>Decoded Barcode Data (not database-verified authenticity)</span>
                  </p>
                  {localBarcodes.map((b) => (
                    <p key={b} className="font-mono text-[11px] text-[#152C37] break-all">
                      {b}
                    </p>
                  ))}
                </div>
              )}

              {data && (
                <>
                  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="rounded-lg bg-[#F8FCFE] border border-[#E2EFF3] p-2">
                      <dt className="text-[#5B7580]">Brand</dt>
                      <dd className="font-bold text-[#0B2336]">{data.packageInfo.brandName || 'Unreadable'}</dd>
                    </div>
                    <div className="rounded-lg bg-[#F8FCFE] border border-[#E2EFF3] p-2">
                      <dt className="text-[#5B7580]">Strength &amp; Form</dt>
                      <dd className="font-bold text-[#0B2336]">
                        {[data.packageInfo.strength, data.packageInfo.dosageForm].filter(Boolean).join(' · ') || 'Unreadable'}
                      </dd>
                    </div>
                    <div className="rounded-lg bg-[#F8FCFE] border border-[#E2EFF3] p-2">
                      <dt className="text-[#5B7580]">Manufacturer</dt>
                      <dd className="font-bold text-[#0B2336]">{data.packageInfo.manufacturer || 'Not visible'}</dd>
                    </div>
                    <div
                      className={`rounded-lg border p-2 ${
                        data.packageInfo.expiryStatus === 'expired'
                          ? 'bg-red-50 border-red-300 text-red-900'
                          : 'bg-[#F8FCFE] border-[#E2EFF3]'
                      }`}
                    >
                      <dt className="text-[#5B7580]">Expiry (EXP)</dt>
                      <dd className="font-bold">
                        {data.packageInfo.expiryDate || 'Not visible'}
                        {data.packageInfo.expiryStatus === 'expired' && ' · EXPIRED'}
                      </dd>
                    </div>
                    <div className="rounded-lg bg-[#F8FCFE] border border-[#E2EFF3] p-2">
                      <dt className="text-[#5B7580]">MFG Date</dt>
                      <dd className="font-bold text-[#0B2336]">{data.packageInfo.manufacturingDate || 'Not visible'}</dd>
                    </div>
                    <div className="rounded-lg bg-[#F8FCFE] border border-[#E2EFF3] p-2">
                      <dt className="text-[#5B7580]">Batch / Lot</dt>
                      <dd className="font-bold text-[#0B2336] font-mono">
                        {data.packageInfo.batchNumber || 'Not visible'}
                      </dd>
                    </div>
                  </dl>

                  {data.packageInfo.printedBarcodeText && (
                    <p className="text-[11px] text-[#35515C]">
                      <strong>Printed barcode digits (OCR only, not database-verified):</strong>{' '}
                      <span className="font-mono">{data.packageInfo.printedBarcodeText}</span>
                    </p>
                  )}

                  {data.comparisons.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="font-bold text-[#0B2336]">Prescription Comparison:</p>
                      {data.comparisons.map((cmp, idx) => (
                        <div
                          key={`${cmp.rxMedicineName}-${idx}`}
                          className={`rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] ${statusPill(cmp.overall)}`}
                        >
                          <span className="font-bold inline-flex items-center gap-1.5">
                            {cmp.overall === 'match' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            )}
                            <span>{cmp.rxMedicineName}</span>
                          </span>
                          <span className="capitalize font-semibold">
                            {cmp.overall === 'match'
                              ? 'Matches readable fields'
                              : cmp.overall === 'mismatch'
                                ? 'Mismatch — ask pharmacist'
                                : 'Needs pharmacist review'}
                          </span>
                          <div className="w-full text-[10.5px] opacity-90 flex flex-wrap gap-x-3 gap-y-0.5">
                            <span>Brand: {cmp.brandMatch}</span>
                            <span>Ingredient: {cmp.activeIngredientMatch}</span>
                            <span>Strength: {cmp.strengthMatch}</span>
                            <span>Form: {cmp.dosageFormMatch}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-950 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{data.authenticityNotice}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
