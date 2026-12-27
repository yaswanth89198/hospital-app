import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  ImageOff,
  Loader2,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatStrengthVsDose,
  normalizeDosageForm,
  resolvePrescriptionImageStatus,
  saveVerifiedPrescription,
  useSavedPrescriptions,
  type SavedVerifiedPrescription,
  type VerifiedPrescriptionMedicine,
} from '../services/verifiedPrescriptionStore';

import type { LocalizedStrings } from '../locales/strings';

interface PrescribedMedicineInfoSectionProps {
  strings?: LocalizedStrings;
  onOpenPrescriptionScanner?: () => void;
  onViewInPharmacy?: (medicineName: string) => void;
}

interface MedicineMatchResponse {
  status?: 'loading' | 'exact_brand' | 'verified_generic' | 'unavailable';
  imageUrl?: string | null;
  title?: string;
  manufacturer?: string | null;
  badge?: string;
  sourceUrl?: string;
  sourceName?: string;
  reason?: string;
  searchFallbackUrl?: string;
}

const MAX_FILE_BYTES = 12 * 1024 * 1024;

export const PrescribedMedicineInfoSection: React.FC<PrescribedMedicineInfoSectionProps> = ({
  strings,
  onOpenPrescriptionScanner,
  onViewInPharmacy,
}) => {
  const { prescriptions, remove } = useSavedPrescriptions();
  const [selectedRxId, setSelectedRxId] = useState<string | null>(null);
  const [rxConsent, setRxConsent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, MedicineMatchResponse>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Automatically pick the newest saved prescription if none explicitly selected
  const activePrescription: SavedVerifiedPrescription | null =
    prescriptions.find((p) => p.id === selectedRxId) || prescriptions[0] || null;

  useEffect(() => {
    if (!activePrescription || activePrescription.items.length === 0) {
      setMatches({});
      return;
    }

    let cancelled = false;

    const loadAllMatches = async () => {
      const initial: Record<string, MedicineMatchResponse> = {};
      activePrescription.items.forEach((_, idx) => {
        initial[`${activePrescription.id}_${idx}`] = { status: 'loading' };
      });
      setMatches(initial);

      await Promise.all(
        activePrescription.items.map(async (item, idx) => {
          const key = `${activePrescription.id}_${idx}`;
          const brandOrName = (item.brandName || item.medicineName || '').trim();
          const genericTerm = (item.genericName || '').trim();

          if (
            (!brandOrName && !genericTerm) ||
            /needs pharmacist|illegible|unclear/i.test(`${brandOrName} ${item.medicineName}`)
          ) {
            if (!cancelled) {
              setMatches((prev) => ({
                ...prev,
                [key]: {
                  status: 'unavailable',
                  reason: 'Medicine name is unclear — confirm with a licensed pharmacist before use.',
                },
              }));
            }
            return;
          }

          try {
            const params = new URLSearchParams({
              brand: item.brandName || item.medicineName || '',
              generic: genericTerm,
              strength: item.strength || item.concentration || '',
              dosageForm: item.dosageForm || '',
              manufacturer: item.manufacturer || '',
            });
            const resp = await fetch(`/api/medicines/match?${params.toString()}`);
            if (!resp.ok) throw new Error('Match lookup failed');
            const data = (await resp.json()) as MedicineMatchResponse;
            if (!cancelled) {
              setMatches((prev) => ({ ...prev, [key]: data }));
            }
          } catch {
            if (!cancelled) {
              setMatches((prev) => ({
                ...prev,
                [key]: {
                  status: 'unavailable',
                  reason: 'Could not verify a real product photo right now.',
                },
              }));
            }
          }
        })
      );
    };

    void loadAllMatches();
    return () => {
      cancelled = true;
    };
  }, [activePrescription]);

  const handleUploadPrescription = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadNotice(null);

    if (!rxConsent) {
      setUploadError('Please confirm patient privacy consent before uploading a doctor’s prescription.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const validType =
      file.type.startsWith('image/') ||
      file.type === 'application/pdf' ||
      /\.(pdf|jpe?g|png|webp)$/i.test(file.name);
    if (!validType) {
      setUploadError('Unsupported file format. Please upload a PDF, JPG, PNG, or WebP prescription.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError('File exceeds 12 MB limit. Please upload a clearer, smaller copy.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('consent', 'true');
      formData.append('files', file, file.name);

      const resp = await fetch('/api/prescriptions/scan', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setUploadError(data?.error || `Prescription scan failed (HTTP ${resp.status}).`);
        return;
      }

      const items: VerifiedPrescriptionMedicine[] = Array.isArray(data?.items) ? data.items : [];
      const rawText = String(data?.rawText || '').trim();

      if (items.length === 0 && !rawText) {
        setUploadError(
          'No readable medicine details were extracted from this file. Try a clearer photo or open the full Prescription Scanner to crop and rotate.'
        );
        return;
      }

      const savedRes = saveVerifiedPrescription({
        fileName: file.name,
        documentType: data?.documentType || 'printed',
        imageQuality: data?.imageQuality || 'fair',
        rawText,
        items,
        consentGranted: true,
        sourceLabel: 'Uploaded directly in Body Scan',
      });

      if (savedRes.saved && savedRes.record) {
        setSelectedRxId(savedRes.record.id);
        setUploadNotice(
          items.length > 0
            ? `Loaded ${items.length} prescribed item${items.length === 1 ? '' : 's'} from "${file.name}". Raw file was not stored.`
            : `Text extracted from "${file.name}", but medicine entries need pharmacist verification.`
        );
      } else {
        setUploadError(savedRes.error || 'Could not save extracted prescription details.');
      }
    } catch {
      setUploadError('Network error while contacting the Prescription Scanner service.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section
      aria-label="Prescribed Medicine Information"
      className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs overflow-hidden"
    >
      {/* Header */}
      <div className="bg-[#EAF6FB] border-b border-[#D2E8EE] px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#008B89] text-white flex items-center justify-center shrink-0">
            <Pill className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#152C37] leading-snug">
              {strings?.rxInfoTitle || 'Prescribed Medicine Information'}
            </h2>
            <p className="text-xs text-[#4C6771] mt-0.5">
              Only shows medicines read from a doctor’s prescription you upload or select. Original medicine names, strengths, and units are always preserved.
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="sr-only"
          onChange={(e) => void handleUploadPrescription(e.target.files?.[0])}
          aria-label="Upload doctor prescription"
        />

        <button
          type="button"
          disabled={uploading || !rxConsent}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[42px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition"
        >
          {uploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Scanning prescription…</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5" />
              <span>Upload prescription</span>
            </>
          )}
        </button>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Mandatory privacy consent before uploading */}
        <label className="flex items-start gap-2.5 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3 text-xs text-[#152C37] cursor-pointer">
          <input
            type="checkbox"
            checked={rxConsent}
            onChange={(e) => {
              setRxConsent(e.target.checked);
              if (e.target.checked) setUploadError(null);
            }}
            className="mt-0.5 w-4 h-4 accent-[#008B89] shrink-0"
          />
          <span className="leading-relaxed">
            <strong>Privacy consent for prescription upload:</strong> I agree to process this doctor’s prescription using OCR to display medicine details. Only extracted text metadata is saved privately in this browser — raw photos and PDFs are <strong>not</strong> stored.
          </span>
        </label>

        {uploadError && (
          <div
            role="alert"
            className="rounded-xl bg-[#FEE2E2] border border-[#DC2626]/35 px-3.5 py-2.5 text-xs font-semibold text-[#991B1B] flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadNotice && (
          <div className="rounded-xl bg-[#ECFDF5] border border-[#10B981]/35 px-3.5 py-2.5 text-xs font-semibold text-[#065F46] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{uploadNotice}</span>
          </div>
        )}

        {/* Saved verified prescription selector */}
        {prescriptions.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between bg-[#F8FBFD] border border-[#E2EFF4] rounded-xl p-3">
            <div className="flex-1 min-w-0">
              <label
                htmlFor="saved-rx-selector"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#07585E] mb-1"
              >
                Select existing verified prescription ({prescriptions.length})
              </label>
              <select
                id="saved-rx-selector"
                value={activePrescription?.id || ''}
                onChange={(e) => setSelectedRxId(e.target.value)}
                className="w-full min-h-[40px] rounded-lg bg-white border border-[#D2E8EE] px-2.5 text-xs font-semibold text-[#152C37]"
              >
                {prescriptions.map((rx) => (
                  <option key={rx.id} value={rx.id}>
                    {rx.fileName} · {rx.items.length} item{rx.items.length === 1 ? '' : 's'} ·{' '}
                    {new Date(rx.savedAt).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>
            {activePrescription && (
              <button
                type="button"
                onClick={() => {
                  remove(activePrescription.id);
                  setSelectedRxId(null);
                }}
                className="min-h-[38px] px-3 rounded-lg bg-white border border-[#DC2626]/30 text-[#991B1B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#FEE2E2]/50 cursor-pointer shrink-0 sm:self-end"
                title="Remove saved prescription metadata from this device"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        )}

        {/* Exact required empty state */}
        {!activePrescription ? (
          <div className="rounded-xl border border-dashed border-[#B7D5DF] bg-[#F3FAFD] px-5 py-7 text-center space-y-2.5">
            <FileText className="w-8 h-8 text-[#008B89] mx-auto" />
            <p className="text-sm font-extrabold text-[#152C37]">
              {strings?.rxInfoEmpty || "Upload a doctor's prescription to view medicine details."}
            </p>
            <p className="text-xs text-[#4C6771] max-w-md mx-auto leading-relaxed">
              Check the privacy consent box above and upload a clear photo or PDF of your doctor’s prescription, or open the full Prescription Scanner for cropping, rotation, and multi-page review.
            </p>
            {onOpenPrescriptionScanner && (
              <button
                type="button"
                onClick={onOpenPrescriptionScanner}
                className="min-h-[40px] px-4 rounded-xl bg-white border border-[#008B89] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#EAF6FB] cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#008B89]" />
                <span>{strings?.rxOpenScanner || 'Open Prescription Scanner'}</span>
              </button>
            )}
          </div>
        ) : activePrescription.items.length === 0 ? (
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 space-y-2 text-xs text-[#78350F]">
            <p className="font-bold">
              Prescription text was saved, but no individual medicine rows were verified yet.
            </p>
            {activePrescription.rawText && (
              <pre className="whitespace-pre-wrap rounded-lg bg-white border border-[#F59E0B]/25 p-3 font-sans text-[#152C37] text-xs max-h-40 overflow-y-auto">
                {activePrescription.rawText}
              </pre>
            )}
            <p>Never guess unclear handwriting. Confirm all items with a licensed pharmacist.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Table Header Bar (clean white & teal alignment) */}
            <div className="hidden md:grid md:grid-cols-12 rounded-xl bg-[#DFF3F2] border border-[#BFE4E2] px-4 py-2 text-xs font-extrabold text-[#07585E]">
              <div className="col-span-8">Medicine &amp; Prescribed Details</div>
              <div className="col-span-4 text-center">Real Product Reference</div>
            </div>

            {activePrescription.items.map((item, idx) => {
              const key = `${activePrescription.id}_${idx}`;
              const match = matches[key];
              const imgStatus = resolvePrescriptionImageStatus(match);
              const strengthDose = formatStrengthVsDose(item);
              const formCategory = normalizeDosageForm(item.dosageForm, item.isInjectable);
              const isUnclear =
                item.needsPharmacistVerification ||
                /unclear|illegible|needs pharmacist/i.test(item.medicineName);

              return (
                <article
                  key={key}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 rounded-xl border border-[#D2E8EE] bg-white p-4 items-start"
                >
                  {/* LEFT SIDE: Verified medicine details */}
                  <div className="md:col-span-8 space-y-2.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block w-1.5 h-6 rounded-full bg-[#008B89] shrink-0" />
                      <h3 className="text-base font-extrabold text-[#152C37] leading-snug">
                        {item.brandName || item.medicineName}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md bg-[#EAF6FB] border border-[#C6E4EE] text-[10.5px] font-bold text-[#07585E]">
                        {formCategory}
                      </span>
                      {item.isInjectable ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#FEE2E2] border border-[#DC2626]/35 text-[10.5px] font-bold text-[#991B1B] inline-flex items-center gap-1">
                          <ShieldAlert className="w-3 h-3" />
                          <span>Clinician-administered only</span>
                        </span>
                      ) : isUnclear ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] border border-[#F59E0B]/40 text-[10.5px] font-bold text-[#92400E] inline-flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Verify with pharmacist</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-[#ECFDF5] border border-[#10B981]/35 text-[10.5px] font-bold text-[#065F46] inline-flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Read from prescription</span>
                        </span>
                      )}
                    </div>

                    {/* Structured fields grid */}
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4C6771]">
                          Brand name
                        </dt>
                        <dd className="font-bold text-[#152C37]">
                          {item.brandName || 'Not specified'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4C6771]">
                          Generic name (verified)
                        </dt>
                        <dd className="font-bold text-[#152C37]">
                          {item.genericName || 'Not verified on prescription'}
                        </dd>
                      </div>

                      {/* Explicitly distinguished: Product Strength vs Prescribed Dose */}
                      <div className="rounded-lg bg-[#F3FAFD] border border-[#DCEEF3] p-2">
                        <dt className="text-[10.5px] font-bold uppercase tracking-wide text-[#07585E]">
                          Product strength &amp; unit
                        </dt>
                        <dd className="font-extrabold text-[#152C37] mt-0.5">
                          {strengthDose.productStrength}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#EAF6FB] border border-[#BFE4E2] p-2">
                        <dt className="text-[10.5px] font-bold uppercase tracking-wide text-[#07585E]">
                          Prescribed dose
                        </dt>
                        <dd className="font-extrabold text-[#152C37] mt-0.5">
                          {strengthDose.prescribedDose}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4C6771]">
                          Dosage form
                        </dt>
                        <dd className="font-semibold text-[#152C37]">{item.dosageForm || formCategory}</dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4C6771]">
                          Route of administration
                        </dt>
                        <dd className="font-semibold text-[#152C37]">
                          {item.route || (item.isInjectable ? 'Injection — clinician administered' : 'Not clearly stated')}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4C6771]">
                          Prescribed frequency
                        </dt>
                        <dd className="font-semibold text-[#152C37]">
                          {item.frequency || 'Not clearly stated'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-[#4C6771]">
                          Prescribed duration
                        </dt>
                        <dd className="font-semibold text-[#152C37]">
                          {item.duration || 'Not clearly stated'}
                        </dd>
                      </div>
                    </dl>

                    {item.originalInstructions && (
                      <div className="rounded-lg bg-[#F8FBFD] border border-[#E2EFF4] px-3 py-2 text-xs text-[#152C37]">
                        <span className="font-bold text-[#07585E]">Doctor-stated instructions: </span>
                        <span>{item.originalInstructions}</span>
                      </div>
                    )}

                    {item.isInjectable && (
                      <div className="rounded-lg bg-[#FEE2E2]/70 border border-[#DC2626]/30 px-3 py-2 text-[11px] font-semibold text-[#7F1D1D]">
                        Safety warning: Never self-inject or adjust injectable doses. Injections must be verified and administered by a qualified healthcare professional.
                      </div>
                    )}

                    {item.verificationReason && (
                      <p className="text-[11px] text-[#92400E] leading-snug">
                        {item.verificationReason}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <p className="text-[10.5px] text-[#647C86]">
                        Source: {activePrescription.sourceLabel} · Quality: {activePrescription.imageQuality} ·{' '}
                        Status:{' '}
                        {activePrescription.verificationStatus === 'verified_from_upload'
                          ? 'Extracted from uploaded prescription (confirm before taking)'
                          : 'Needs pharmacist verification'}
                      </p>
                      {onViewInPharmacy && (
                        <button
                          type="button"
                          onClick={() =>
                            onViewInPharmacy(item.brandName || item.genericName || item.medicineName)
                          }
                          className="min-h-[34px] px-3 rounded-lg bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition"
                        >
                          <Pill className="w-3.5 h-3.5" />
                          <span>View in Pharmacy</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* RIGHT SIDE: Verified real-world product photograph (NO chemical structures or fake packaging) */}
                  <div className="md:col-span-4 rounded-xl border border-[#DCEEF3] bg-[#F8FBFD] p-3 flex flex-col items-center justify-center text-center min-h-[168px]">
                    {match?.status === 'loading' ? (
                      <div className="space-y-2 text-[#4C6771]">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#008B89]" />
                        <p className="text-[11px] font-semibold">Checking verified product photo…</p>
                      </div>
                    ) : imgStatus.hasVerifiedImage && match?.imageUrl ? (
                      <div className="space-y-2 w-full">
                        <div className="bg-white rounded-lg border border-[#E2EFF4] p-2 flex items-center justify-center h-32">
                          <img
                            src={match.imageUrl}
                            alt={match.title || item.brandName || item.medicineName}
                            className="max-h-full max-w-full object-contain"
                            loading="lazy"
                          />
                        </div>
                        <div className="text-[10.5px] font-bold text-[#07585E]">
                          {imgStatus.label}
                        </div>
                        {match.manufacturer && (
                          <div className="text-[10px] text-[#4C6771]">
                            Manufacturer: {match.manufacturer}
                          </div>
                        )}
                        {match.sourceUrl && (
                          <a
                            href={match.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#008B89] hover:underline"
                          >
                            <span>{match.sourceName || 'View source'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1.5 text-[#4C6771] px-2">
                        <ImageOff className="w-7 h-7 mx-auto text-[#94A3B8]" />
                        <p className="text-xs font-bold text-[#152C37]">
                          Exact product image unavailable
                        </p>
                        <p className="text-[10.5px] leading-snug text-[#647C86]">
                          {imgStatus.label} No chemical formula or substitute brand image is shown.
                        </p>
                        {match?.searchFallbackUrl && (
                          <a
                            href={match.searchFallbackUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#008B89] hover:underline pt-1"
                          >
                            <span>Check pharmacy listing</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
