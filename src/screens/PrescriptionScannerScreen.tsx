import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  StopCircle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ScannerLanguageBar } from '../components/ScannerLanguageBar';
import { ScannerResultRow } from '../components/ScannerResultRow';
import { DocumentImageEditor } from '../components/DocumentImageEditor';
import {
  HandwritingEvidenceViewer,
  type EvidenceBoxCoords,
} from '../components/HandwritingEvidenceViewer';
import { PackageVerifierCard } from '../components/PackageVerifierCard';
import { MedicineAvailabilityCard } from '../components/journey/MedicineAvailabilityCard';
import {
  analyzeDocumentImage,
  buildProcessedDocumentFile,
  DEFAULT_EDIT_OPTIONS,
  hasEdits,
  type DocumentEditOptions,
  type ImageQualityReport,
} from '../utils/documentImageProcessor';
import { toLocalDateKey } from '../services/calendarStore';
import { getScannerLanguage } from '../data/scannerLanguages';
import { saveVerifiedPrescription } from '../services/verifiedPrescriptionStore';

interface PrescriptionItem {
  medicineName: string;
  genericName: string;
  brandName: string;
  composition?: string;
  manufacturer?: string;
  strength: string;
  concentration?: string;
  dosageForm: string;
  route?: string;
  isInjectable?: boolean;
  dosage: string;
  frequency: string;
  duration: string;
  originalInstructions: string;
  generalUses: string;
  rawLineSnippet?: string;
  evidenceBox?: EvidenceBoxCoords | null;
  needsPharmacistVerification: boolean;
  verificationReason: string;
}

interface SafetyAlert {
  type: 'duplicate_ingredient' | 'strength_difference' | 'injectable_review';
  severity: 'warning' | 'info';
  title: string;
  detail: string;
  itemIndices: number[];
}

interface SelectedUploadFile {
  id: string;
  /** Original unmodified File — always preserved for preview & reset */
  file: File;
  name: string;
  mimeType: string;
  sizeLabel: string;
  isImage: boolean;
  previewUrl: string | null;
  quality: ImageQualityReport | null;
  edits: DocumentEditOptions;
  processedFile: File | null;
  processedPreviewUrl: string | null;
  processingPreview: boolean;
}

interface MedicineRefMatch {
  status: 'loading' | 'exact_brand' | 'verified_generic' | 'unavailable';
  title?: string;
  manufacturer?: string | null;
  badge?: string;
  imageUrl?: string | null;
  sourceUrl?: string;
  sourceName?: string;
  reason?: string;
  searchFallbackUrl?: string;
}

interface PrescriptionScanResult {
  pagesProcessed: number;
  batchesProcessed: number;
  documentType: 'printed' | 'handwritten' | 'mixed' | 'unclear';
  imageQuality: 'good' | 'fair' | 'poor';
  qualityIssues: string[];
  documentNotes: string;
  rawText: string;
  hasPartialResults: boolean;
  usedHandwritingRetry: boolean;
  safetyAlerts: SafetyAlert[];
  items: PrescriptionItem[];
}

type ProcessingStage =
  | 'idle'
  | 'selected'
  | 'uploading'
  | 'reading'
  | 'extracting'
  | 'completed'
  | 'error';

interface PrescriptionScannerScreenProps {
  onDocumentError?: (title: string, body: string) => void;
  onOpenHospitals?: () => void;
  onAddCalendarReminder?: (payload: {
    title: string;
    date: string;
    time?: string;
    notes?: string;
  }) => void;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const ALLOWED_EXT = /\.(jpe?g|png|webp|pdf)$/i;
const MAX_FILES = 10;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const CLIENT_TIMEOUT_MS = 90_000;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const STAGE_LABEL: Record<ProcessingStage, string> = {
  idle: '',
  selected: 'File selected',
  uploading: 'Uploading document…',
  reading: 'Reading document pages…',
  extracting: 'Extracting medicine details…',
  completed: 'Scan completed',
  error: 'Scan failed',
};

export const PrescriptionScannerScreen: React.FC<PrescriptionScannerScreenProps> = ({
  onDocumentError,
  onOpenHospitals,
  onAddCalendarReminder,
}) => {
  const [consentChecked, setConsentChecked] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>([]);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [stage, setStage] = useState<ProcessingStage>('idle');
  const [fileError, setFileError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [result, setResult] = useState<PrescriptionScanResult | null>(null);
  const [showOriginalPdf, setShowOriginalPdf] = useState(false);
  const [zoomedUrl, setZoomedUrl] = useState<string | null>(null);
  const [zoomedMeta, setZoomedMeta] = useState<{
    title?: string;
    manufacturer?: string | null;
    sourceUrl?: string;
    sourceName?: string;
  } | null>(null);
  const [selectedEvidenceIdx, setSelectedEvidenceIdx] = useState<number | null>(null);
  const [calendarDraftItem, setCalendarDraftItem] = useState<PrescriptionItem | null>(null);
  const [calDate, setCalDate] = useState(() => toLocalDateKey(new Date()));
  const [calTime, setCalTime] = useState('09:00');
  const [calConfirmed, setCalConfirmed] = useState(false);
  const [calSavedBanner, setCalSavedBanner] = useState<string | null>(null);
  const [copiedRaw, setCopiedRaw] = useState(false);
  const [showRawText, setShowRawText] = useState(true);

  // Per-row async medicine reference photo matches keyed by item index
  const [refMatches, setRefMatches] = useState<Record<number, MedicineRefMatch>>({});

  // Translation & Read Aloud state
  const [language, setLanguage] = useState('en');
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [translatedUses, setTranslatedUses] = useState<Record<string, string[]>>({});
  const [translatedNotes, setTranslatedNotes] = useState<Record<string, string>>({});

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addPageInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stageTimersRef = useRef<number[]>([]);

  const clearStageTimers = () => {
    for (const id of stageTimersRef.current) window.clearTimeout(id);
    stageTimersRef.current = [];
  };

  const revokeUrls = (list: SelectedUploadFile[]) => {
    for (const f of list) {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
      if (f.processedPreviewUrl) URL.revokeObjectURL(f.processedPreviewUrl);
    }
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearStageTimers();
      setSelectedFiles((prev) => {
        revokeUrls(prev);
        return prev;
      });
    };
  }, []);

  const clearResultsOnly = () => {
    setResult(null);
    setRefMatches({});
    setScanError(null);
    setTranslatedUses({});
    setTranslatedNotes({});
    setTranslationError(null);
    setLanguage('en');
    setShowOriginalPdf(false);
    setCopiedRaw(false);
    setShowRawText(true);
  };

  const handleFilesSelected = async (fileList: FileList | null, append = false) => {
    if (!fileList || fileList.length === 0) return;
    setFileError(null);
    setScanError(null);

    if (!consentChecked) {
      setFileError(
        'Patient processing consent is required before uploading a prescription. Please tick the consent box first.'
      );
      return;
    }

    const incoming = Array.from(fileList);
    const existingCount = append ? selectedFiles.length : 0;
    if (existingCount + incoming.length > MAX_FILES) {
      setFileError(`Please select up to ${MAX_FILES} files at a time.`);
      return;
    }

    const prepared: SelectedUploadFile[] = [];
    for (const file of incoming) {
      const validType = ALLOWED_TYPES.has(file.type) || ALLOWED_EXT.test(file.name);
      if (!validType) {
        setFileError(`Unsupported file "${file.name}". Choose a PDF, JPG, JPEG, PNG, or WebP file.`);
        continue;
      }
      if (file.size === 0) {
        setFileError(`"${file.name}" is empty.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setFileError(`"${file.name}" exceeds 15 MB.`);
        continue;
      }
      const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);
      const previewUrl = isImage || file.type === 'application/pdf' ? URL.createObjectURL(file) : null;
      const quality = isImage ? await analyzeDocumentImage(file) : null;
      prepared.push({
        id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        sizeLabel: formatBytes(file.size),
        isImage,
        previewUrl,
        quality,
        edits: DEFAULT_EDIT_OPTIONS,
        processedFile: null,
        processedPreviewUrl: null,
        processingPreview: false,
      });
    }

    if (prepared.length === 0) return;

    clearResultsOnly();
    setStage('selected');
    if (append) {
      setSelectedFiles((prev) => [...prev, ...prepared]);
    } else {
      setSelectedFiles((prev) => {
        revokeUrls(prev);
        return prepared;
      });
      setActivePreviewIdx(0);
    }
  };

  const handleUpdateFileEdits = async (fileId: string, nextEdits: DocumentEditOptions) => {
    const target = selectedFiles.find((f) => f.id === fileId);
    if (!target || !target.isImage) return;

    if (!hasEdits(nextEdits)) {
      setSelectedFiles((prev) =>
        prev.map((f) => {
          if (f.id !== fileId) return f;
          if (f.processedPreviewUrl) URL.revokeObjectURL(f.processedPreviewUrl);
          return {
            ...f,
            edits: nextEdits,
            processedFile: null,
            processedPreviewUrl: null,
            processingPreview: false,
          };
        })
      );
      return;
    }

    setSelectedFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, edits: nextEdits, processingPreview: true } : f))
    );

    try {
      const processed = await buildProcessedDocumentFile(target.file, nextEdits);
      setSelectedFiles((prev) =>
        prev.map((f) => {
          if (f.id !== fileId) return f;
          if (f.processedPreviewUrl) URL.revokeObjectURL(f.processedPreviewUrl);
          return {
            ...f,
            edits: nextEdits,
            processedFile: processed.file,
            processedPreviewUrl: processed.previewUrl,
            processingPreview: false,
          };
        })
      );
    } catch {
      setSelectedFiles((prev) =>
        prev.map((f) => (f.id === fileId ? { ...f, processingPreview: false } : f))
      );
    }
  };

  const handleRemoveFile = (id: string) => {
    setSelectedFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      if (target?.processedPreviewUrl) URL.revokeObjectURL(target.processedPreviewUrl);
      const next = prev.filter((f) => f.id !== id);
      setActivePreviewIdx((idx) => Math.max(0, Math.min(idx, next.length - 1)));
      if (next.length === 0) setStage('idle');
      return next;
    });
    clearResultsOnly();
  };

  const handleCancelScan = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    clearStageTimers();
    setStage('selected');
    setScanError('Scan cancelled by user.');
  };

  const handleDeleteAllRecords = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    clearStageTimers();
    setSelectedFiles((prev) => {
      revokeUrls(prev);
      return [];
    });
    setActivePreviewIdx(0);
    clearResultsOnly();
    setFileError(null);
    setStage('idle');
  };

  const handleScanPrescription = async () => {
    if (!consentChecked) {
      setScanError('Patient privacy consent is required before scanning your prescription.');
      return;
    }
    if (selectedFiles.length === 0) {
      setScanError('Please select a prescription image or PDF first.');
      return;
    }

    abortRef.current?.abort();
    clearStageTimers();
    clearResultsOnly();

    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => {
      controller.abort('timeout');
    }, CLIENT_TIMEOUT_MS);

    setStage('uploading');
    stageTimersRef.current.push(
      window.setTimeout(() => setStage((s) => (s === 'uploading' ? 'reading' : s)), 1100),
      window.setTimeout(() => setStage((s) => (s === 'reading' ? 'extracting' : s)), 2600)
    );

    try {
      const formData = new FormData();
      formData.append('consent', 'true');
      for (const item of selectedFiles) {
        // Send processed OCR copy when user adjusted rotation/crop/contrast; original remains untouched
        const fileToSend = item.processedFile ?? item.file;
        formData.append('files', fileToSend, item.name);
      }

      // Do NOT manually set Content-Type; browser automatically sets multipart boundary
      const resp = await fetch('/api/prescriptions/scan', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const msg = data?.error || `Scan failed (HTTP ${resp.status}).`;
        setStage('error');
        setScanError(msg);
        onDocumentError?.('Prescription scan failed', msg);
        return;
      }

      const items: PrescriptionItem[] = Array.isArray(data?.items) ? data.items : [];
      const rawText = String(data?.rawText ?? '').trim();

      if (!rawText && items.length === 0) {
        const msg =
          'No readable text was extracted from this document. Try rotating, cropping closer, enhancing contrast, or retaking in better lighting.';
        setStage('error');
        setScanError(msg);
        onDocumentError?.('Prescription scan failed', msg);
        return;
      }

      setResult({
        pagesProcessed: Number(data.pagesProcessed || selectedFiles.length),
        batchesProcessed: Number(data.batchesProcessed || 1),
        documentType: data.documentType || 'printed',
        imageQuality: data.imageQuality || 'fair',
        qualityIssues: Array.isArray(data.qualityIssues) ? data.qualityIssues : [],
        documentNotes: String(data.documentNotes || ''),
        rawText,
        hasPartialResults: Boolean(data.hasPartialResults || (rawText && items.length === 0)),
        usedHandwritingRetry: Boolean(data.usedHandwritingRetry),
        safetyAlerts: Array.isArray(data.safetyAlerts) ? data.safetyAlerts : [],
        items,
      });
      // Persist extracted metadata locally (NO raw image/PDF blobs) for reuse in Body Scan
      saveVerifiedPrescription({
        fileName: selectedFiles.map((f) => f.name).join(', ') || 'Prescription upload',
        documentType: data.documentType || 'printed',
        imageQuality: data.imageQuality || 'fair',
        rawText,
        consentGranted: true,
        sourceLabel: 'Prescription Scanner (OCR)',
        items,
      });
      setSelectedEvidenceIdx(null);
      setStage('completed');
    } catch (err) {
      const isAbort = (err as Error)?.name === 'AbortError';
      const timedOut = controller.signal.reason === 'timeout';
      const msg = timedOut
        ? 'The scan timed out. Please retry with fewer pages or a clearer photo.'
        : isAbort
          ? 'Scan cancelled.'
          : 'Network error while uploading the prescription. Please check your connection and retry.';
      setStage(isAbort && !timedOut ? 'selected' : 'error');
      setScanError(msg);
      if (!isAbort || timedOut) onDocumentError?.('Prescription scan failed', msg);
    } finally {
      window.clearTimeout(timeoutId);
      clearStageTimers();
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  // Load verified exact real-world packaging photographs per row (never chemical structures or wrong brands)
  useEffect(() => {
    if (!result || result.items.length === 0) return;
    let cancelled = false;

    const loadRefs = async () => {
      const init: Record<number, MedicineRefMatch> = {};
      result.items.forEach((_, idx) => {
        init[idx] = { status: 'loading' };
      });
      setRefMatches(init);

      await Promise.all(
        result.items.map(async (item, idx) => {
          const brandOrName = (item.brandName || item.medicineName || '').trim();
          const genericTerm = (item.genericName || '').trim();
          if (
            (!brandOrName && !genericTerm) ||
            /needs pharmacist|illegible|unclear/i.test(`${brandOrName} ${item.medicineName}`)
          ) {
            if (!cancelled) {
              setRefMatches((prev) => ({
                ...prev,
                [idx]: {
                  status: 'unavailable',
                  reason: 'Medicine name is unclear — confirm with a licensed pharmacist.',
                },
              }));
            }
            return;
          }

          try {
            const params = new URLSearchParams({
              brand: item.brandName || item.medicineName || '',
              generic: genericTerm,
              strength: item.strength || '',
              dosageForm: item.dosageForm || '',
              manufacturer: item.manufacturer || '',
            });
            const resp = await fetch(`/api/medicines/match?${params.toString()}`);
            if (!resp.ok) throw new Error('match failed');
            const data = (await resp.json()) as {
              status?: 'exact_brand' | 'verified_generic' | 'unavailable';
              imageUrl?: string | null;
              title?: string;
              manufacturer?: string | null;
              badge?: string;
              sourceUrl?: string;
              sourceName?: string;
              reason?: string;
              searchFallbackUrl?: string;
            };

            if (!cancelled) {
              if (!data.imageUrl || data.status === 'unavailable') {
                setRefMatches((prev) => ({
                  ...prev,
                  [idx]: {
                    status: 'unavailable',
                    imageUrl: null,
                    reason: data.reason,
                    searchFallbackUrl: data.searchFallbackUrl,
                  },
                }));
              } else {
                setRefMatches((prev) => ({
                  ...prev,
                  [idx]: {
                    status: data.status === 'exact_brand' ? 'exact_brand' : 'verified_generic',
                    title: data.title,
                    manufacturer: data.manufacturer,
                    badge: data.badge,
                    imageUrl: data.imageUrl,
                    sourceUrl: data.sourceUrl,
                    sourceName: data.sourceName,
                  },
                }));
              }
            }
          } catch {
            if (!cancelled) {
              setRefMatches((prev) => ({
                ...prev,
                [idx]: {
                  status: 'unavailable',
                  reason: 'Product image lookup failed. Extracted prescription text is preserved.',
                },
              }));
            }
          }
        })
      );
    };

    void loadRefs();
    return () => {
      cancelled = true;
    };
  }, [result]);

  const handleLanguageChange = useCallback(
    async (nextCode: string) => {
      setLanguage(nextCode);
      setTranslationError(null);
      if (!result || nextCode === 'en') return;
      if (translatedUses[nextCode]) return;

      const usesList = result.items.map(
        (it) => it.generalUses || 'Verify medicine details with a licensed pharmacist.'
      );
      const payloadTexts = result.documentNotes ? [result.documentNotes, ...usesList] : usesList;

      setTranslating(true);
      try {
        const resp = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetLanguage: nextCode, texts: payloadTexts }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !Array.isArray(data?.translations)) {
          setTranslationError(
            data?.error || 'Translation unavailable. Showing original English explanations.'
          );
          return;
        }
        if (result.documentNotes) {
          setTranslatedNotes((prev) => ({ ...prev, [nextCode]: String(data.translations[0] ?? '') }));
          setTranslatedUses((prev) => ({
            ...prev,
            [nextCode]: data.translations.slice(1).map(String),
          }));
        } else {
          setTranslatedUses((prev) => ({
            ...prev,
            [nextCode]: data.translations.map(String),
          }));
        }
      } catch {
        setTranslationError('Translation request failed. Showing original English explanations.');
      } finally {
        setTranslating(false);
      }
    },
    [result, translatedUses]
  );

  const activeUses = useMemo(() => {
    if (!result) return [];
    if (language !== 'en' && translatedUses[language]) return translatedUses[language];
    return result.items.map((it) => it.generalUses);
  }, [result, language, translatedUses]);

  const activeDocNote = useMemo(() => {
    if (!result) return '';
    if (language !== 'en' && translatedNotes[language]) return translatedNotes[language];
    return result.documentNotes;
  }, [result, language, translatedNotes]);

  const speechText = useMemo(() => {
    if (!result) return '';
    return result.items
      .map((item, idx) => `${item.medicineName}. ${activeUses[idx] || ''}`.trim())
      .join(' ');
  }, [result, activeUses]);

  const isBusy = stage === 'uploading' || stage === 'reading' || stage === 'extracting';
  const activeLangMeta = getScannerLanguage(language);
  const currentFile = selectedFiles[activePreviewIdx];

  return (
    <div className="space-y-4">
      {/* Bright Photographic Banner Header matching reference design */}
      <div className="relative rounded-3xl overflow-hidden border border-[#CFE4EC] shadow-xs bg-white min-h-[124px] sm:min-h-[146px] flex items-center">
        <img
          src="/src/assets/images/bg_rx_desk_1798126398149.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/75 to-white/10" />
        <div className="relative z-10 w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-lg">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2336] tracking-tight">
              Prescription Scan
            </h1>
            <p className="text-xs sm:text-sm text-[#244353] mt-1 font-medium">
              Extracts readable medicines from your prescription and explains them in simple terms.
            </p>
            <div className="w-12 h-1 rounded-full bg-[#008B89] mt-2.5" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(selectedFiles.length > 0 || result) && (
              <button
                type="button"
                onClick={handleDeleteAllRecords}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/95 border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-red-50 cursor-pointer shadow-2xs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete record</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Scan new file</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hidden inputs — unified pipeline (append=false by default for both camera & gallery) */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, false);
          e.target.value = '';
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.jpg,.jpeg,.png,.webp"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, false);
          e.target.value = '';
        }}
      />
      <input
        ref={addPageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.jpg,.jpeg,.png,.webp"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, true);
          e.target.value = '';
        }}
      />

      {/* Upload & Mandatory Processing Consent */}
      <section className="rounded-3xl bg-white/92 backdrop-blur-sm border border-[#CFE4EC] p-4 space-y-3.5 shadow-2xs">
        <label className="flex items-start gap-2.5 rounded-2xl bg-[#F3FAFD] border border-[#CFE4EC] p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => {
              setConsentChecked(e.target.checked);
              if (e.target.checked) {
                setFileError(null);
                setScanError(null);
              }
            }}
            className="mt-0.5 w-4 h-4 accent-[#008B89] shrink-0"
          />
          <span className="text-xs text-[#152C37] leading-relaxed">
            <ShieldCheck className="w-3.5 h-3.5 inline text-[#008B89] mr-1 -mt-0.5" />
            <strong>Document processing consent (required):</strong> I consent to send this prescription over HTTPS to the configured server-side OCR service (<code className="text-[11px]">store: false</code> requested). This app does not save your document to any cloud database without separate cloud-storage consent.
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Take Prescription Photo</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-xl bg-[#EAF6FB] hover:bg-[#DFF3F2] border border-[#008B89]/30 text-[#07585E] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload PDF / Gallery / WhatsApp File</span>
          </button>
        </div>

        <p className="text-[11px] text-[#4C6771]">
          Accepts PDF (including scanned multi-page PDFs), JPG, JPEG, PNG, and WebP up to 15 MB per file. Previous results clear automatically when you pick a new document.
        </p>

        {fileError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{fileError}</span>
          </div>
        )}

        {/* Selected Files Strip */}
        {selectedFiles.length > 0 && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#152C37]">
                Selected file{selectedFiles.length > 1 ? 's' : ''} ({selectedFiles.length})
              </span>
              {stage !== 'idle' && (
                <span
                  className={`inline-flex items-center gap-1.5 font-bold ${
                    stage === 'completed'
                      ? 'text-emerald-700'
                      : stage === 'error'
                        ? 'text-red-700'
                        : 'text-[#008B89]'
                  }`}
                >
                  {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {stage === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{STAGE_LABEL[stage]}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 items-stretch">
              {selectedFiles.map((f, idx) => (
                <div
                  key={f.id}
                  className={`relative rounded-xl border p-2 w-32 bg-[#F8FCFE] space-y-1 ${
                    idx === activePreviewIdx ? 'border-[#008B89] ring-1 ring-[#008B89]' : 'border-[#D2E8EE]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(f.id)}
                    aria-label={`Remove ${f.name}`}
                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-white border border-[#D2E8EE] text-[#4C6771] hover:text-red-600 flex items-center justify-center shadow-2xs cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePreviewIdx(idx)}
                    className="w-full h-16 rounded-lg overflow-hidden bg-white flex items-center justify-center cursor-pointer"
                  >
                    {f.mimeType === 'application/pdf' ? (
                      <div className="flex flex-col items-center text-[#008B89] gap-1">
                        <FileText className="w-6 h-6" />
                        <span className="text-[10px] font-bold">PDF</span>
                      </div>
                    ) : f.previewUrl ? (
                      <img src={f.previewUrl} alt={f.name} className="w-full h-full object-contain" />
                    ) : null}
                  </button>
                  <p className="text-[10px] font-bold text-[#152C37] truncate" title={f.name}>
                    {f.name}
                  </p>
                  <p className="text-[9.5px] text-[#647C86]">
                    {f.sizeLabel}
                    {f.processedFile ? ' · Edited copy' : ''}
                  </p>
                </div>
              ))}

              {selectedFiles.length < MAX_FILES && (
                <button
                  type="button"
                  onClick={() => addPageInputRef.current?.click()}
                  className="w-28 rounded-xl border border-dashed border-[#008B89]/50 bg-[#F3FAFD] hover:bg-[#EAF6FB] text-[#07585E] flex flex-col items-center justify-center gap-1 p-2 text-[11px] font-bold cursor-pointer min-h-[104px]"
                >
                  <Plus className="w-5 h-5" />
                  <span>Add page</span>
                </button>
              )}
            </div>

            {/* Immediate Full-Size Original Photo Preview + Editor Controls */}
            {currentFile?.isImage && currentFile.previewUrl && (
              <DocumentImageEditor
                originalPreviewUrl={currentFile.previewUrl}
                processedPreviewUrl={currentFile.processedPreviewUrl}
                fileName={currentFile.name}
                edits={currentFile.edits}
                quality={currentFile.quality}
                isProcessingPreview={currentFile.processingPreview}
                onChangeEdits={(nextEdits) => void handleUpdateFileEdits(currentFile.id, nextEdits)}
                onRetake={() => cameraInputRef.current?.click()}
                onOpenFullscreen={(url) => setZoomedUrl(url)}
              />
            )}

            <div className="flex flex-wrap items-center gap-2">
              {!isBusy ? (
                <button
                  type="button"
                  onClick={handleScanPrescription}
                  disabled={!consentChecked}
                  className="min-h-[44px] px-5 rounded-xl bg-[#07585E] hover:bg-[#054348] text-white text-sm font-extrabold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {stage === 'error' ? <RotateCcw className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                  <span>{stage === 'error' ? 'Retry Scan' : 'Scan Prescription'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCancelScan}
                  className="min-h-[44px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
                >
                  <StopCircle className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              )}
              {currentFile && !currentFile.isImage && (
                <button
                  type="button"
                  onClick={() => setShowOriginalPdf((v) => !v)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-xs font-bold hover:bg-[#F3FAFD] cursor-pointer"
                >
                  {showOriginalPdf ? 'Hide PDF preview' : 'Preview PDF'}
                </button>
              )}
            </div>

            {showOriginalPdf && currentFile && !currentFile.isImage && currentFile.previewUrl && (
              <div className="rounded-xl border border-[#DCEBF0] bg-[#F8FCFE] p-2">
                <iframe
                  title={currentFile.name}
                  src={currentFile.previewUrl}
                  className="w-full h-80 rounded-lg bg-white"
                />
              </div>
            )}
          </div>
        )}

        {scanError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{scanError}</span>
            </div>
            {selectedFiles.length > 0 && !isBusy && (
              <button
                type="button"
                onClick={handleScanPrescription}
                className="px-3 py-1 rounded-lg bg-white border border-red-300 text-red-800 font-bold text-[11px] hover:bg-red-100 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        )}
      </section>

      {/* Extracted Results — Exact unified row-by-row 75% / 25% layout matching reference */}
      {result && (
        <div className="space-y-3.5">
          <ScannerLanguageBar
            language={language}
            onLanguageChange={handleLanguageChange}
            translating={translating}
            translationError={translationError}
            speechText={speechText}
          />

          {result.imageQuality !== 'good' && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-950 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong className="capitalize">Document readability: {result.imageQuality}.</strong>{' '}
                {result.qualityIssues.join(' · ') || 'Confirm any unclear handwriting with a licensed pharmacist.'}
              </span>
            </div>
          )}

          {result.rawText && (
            <section className="rounded-2xl bg-white border border-[#CFE4EC] shadow-xs overflow-hidden">
              <div className="bg-[#EEF7FA] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#DCEBF0]">
                <div className="text-xs font-extrabold text-[#0B2336] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#008B89]" />
                  <span>Step 1 · Readable Document Text</span>
                  <span className="text-[10px] font-semibold text-[#4C6771] capitalize">
                    ({result.documentType}
                    {result.usedHandwritingRetry ? ' · enhanced reading pass' : ''})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(result.rawText).then(() => {
                        setCopiedRaw(true);
                        window.setTimeout(() => setCopiedRaw(false), 1800);
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#CFE4EC] text-[11px] font-bold text-[#07585E] inline-flex items-center gap-1 hover:bg-[#F3FAFD] cursor-pointer"
                  >
                    {copiedRaw ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedRaw ? 'Copied' : 'Copy text'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRawText((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#CFE4EC] text-[11px] font-bold text-[#35515C] hover:bg-[#F3FAFD] cursor-pointer"
                  >
                    {showRawText ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              {showRawText && (
                <pre className="px-4 py-3 text-xs text-[#152C37] whitespace-pre-wrap font-mono leading-relaxed bg-[#FBFDFE] max-h-60 overflow-auto">
                  {result.rawText}
                </pre>
              )}
            </section>
          )}

          {result.hasPartialResults && (
            <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-2.5 text-xs text-amber-950 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>Partial extraction shown:</strong> One or more lines looked unclear or handwritten. Unreadable sections were preserved above rather than discarded — please confirm every medicine name and dose with a licensed pharmacist.
              </span>
            </div>
          )}

          {result.safetyAlerts && result.safetyAlerts.length > 0 && (
            <section className="space-y-2" aria-label="Medication Safety Alerts">
              {result.safetyAlerts.map((alert, idx) => (
                <div
                  key={`${alert.type}-${idx}`}
                  className="rounded-2xl bg-red-50 border border-red-300 px-4 py-2.5 text-xs text-red-950 flex items-start gap-2.5"
                >
                  <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-extrabold">{alert.title}</p>
                    <p className="text-[11px] leading-snug">{alert.detail}</p>
                  </div>
                </div>
              ))}
            </section>
          )}

          {selectedEvidenceIdx !== null &&
            result.items[selectedEvidenceIdx] &&
            currentFile?.isImage &&
            currentFile.previewUrl && (
              <HandwritingEvidenceViewer
                imageUrl={currentFile.previewUrl}
                medicineName={result.items[selectedEvidenceIdx].medicineName}
                rawLineSnippet={
                  result.items[selectedEvidenceIdx].rawLineSnippet ||
                  result.items[selectedEvidenceIdx].originalInstructions ||
                  ''
                }
                evidenceBox={result.items[selectedEvidenceIdx].evidenceBox ?? null}
                needsPharmacistVerification={
                  result.items[selectedEvidenceIdx].needsPharmacistVerification
                }
                verificationReason={result.items[selectedEvidenceIdx].verificationReason}
                onClose={() => setSelectedEvidenceIdx(null)}
              />
            )}

          {calSavedBanner && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs text-emerald-900 font-semibold flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>{calSavedBanner}</span>
              </span>
              <button
                type="button"
                onClick={() => setCalSavedBanner(null)}
                className="text-[11px] underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <div
            className="rounded-2xl bg-white border border-[#CFE4EC] shadow-xs overflow-hidden"
            dir={activeLangMeta.rtl ? 'rtl' : 'ltr'}
          >
            {/* Unified Header Row — EXACT 70% / 30% */}
            <div
              className="bg-[#DCF0F2] px-3 sm:px-4 py-2.5 grid items-center gap-3 sm:gap-4 text-xs sm:text-sm font-extrabold text-[#0B2336]"
              style={{ gridTemplateColumns: 'minmax(0, 7fr) minmax(0, 3fr)' }}
            >
              <div>
                Step 2 · Medicine &amp; Extracted Details
                <span className="ml-2 text-[10.5px] font-semibold text-[#35515C]">
                  ({result.items.length} item{result.items.length === 1 ? '' : 's'} · {result.pagesProcessed} page{result.pagesProcessed > 1 ? 's' : ''})
                </span>
              </div>
              <div className="text-right sm:text-center">Product Photo</div>
            </div>

            {activeDocNote && (
              <div className="px-4 py-2 bg-[#F5FAFC] border-t border-[#DCEBF0] text-xs text-[#35515C]">
                {activeDocNote}
              </div>
            )}

            {result.items.length === 0 && (
              <div className="px-4 py-5 text-xs text-[#35515C] space-y-2 border-t border-[#DCEBF0]">
                <p className="font-bold text-[#0B2336]">
                  No structured medicine rows could be verified with confidence yet.
                </p>
                <p>
                  All readable text is displayed above in Step 1. Try rotating, cropping closer to the medicine lines, turning on <strong>Enhance contrast</strong>, or verify the original prescription with your pharmacist.
                </p>
              </div>
            )}

            {result.items.map((item, idx) => {
              const ref = refMatches[idx];
              const badge =
                ref?.status === 'exact_brand'
                  ? ref.badge || 'Verified brand label photo'
                  : ref?.status === 'verified_generic'
                    ? ref.badge || 'Verified generic label photo'
                    : undefined;
              const manufacturerDisplay = item.manufacturer || ref?.manufacturer || '';
              const strengthLine = [
                item.dosageForm ? `Type: ${item.dosageForm}` : '',
                item.strength ? `Strength: ${item.strength}` : '',
                item.concentration ? `Conc: ${item.concentration}` : '',
                item.route ? `Route: ${item.route}` : '',
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <ScannerResultRow
                  key={`${item.medicineName}-${idx}`}
                  gridRatio="70_30"
                  selected={selectedEvidenceIdx === idx}
                  onRowClick={
                    currentFile?.isImage && currentFile.previewUrl
                      ? () => setSelectedEvidenceIdx(idx)
                      : undefined
                  }
                  accentTone={
                    item.isInjectable
                      ? 'red'
                      : item.needsPharmacistVerification
                        ? 'amber'
                        : 'teal'
                  }
                  rowHighlightClass={
                    item.isInjectable
                      ? 'bg-red-50/25'
                      : item.needsPharmacistVerification
                        ? 'bg-amber-50/35'
                        : 'bg-white'
                  }
                  imageSrc={ref?.imageUrl || undefined}
                  imageLoading={!ref || ref.status === 'loading'}
                  imageAlt={ref?.title || `${item.medicineName} product photo`}
                  imageBadge={badge}
                  imageCaption={
                    ref?.status === 'exact_brand' || ref?.status === 'verified_generic'
                      ? manufacturerDisplay || ref.title
                      : undefined
                  }
                  imageUnavailableText="Exact product image unavailable"
                  onImageClick={
                    ref?.imageUrl
                      ? () => {
                          setZoomedMeta({
                            title: ref.title || item.medicineName,
                            manufacturer: ref.manufacturer || item.manufacturer || null,
                            sourceUrl: ref.sourceUrl,
                            sourceName: ref.sourceName,
                          });
                          setZoomedUrl(ref.imageUrl!);
                        }
                      : undefined
                  }
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#0B2336]">
                      {item.medicineName}
                    </h2>
                    {item.isInjectable && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-100 text-red-900 text-[10px] font-extrabold">
                        Injectable · verify dose &amp; route
                      </span>
                    )}
                    {item.needsPharmacistVerification && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                        <AlertTriangle className="w-3 h-3" />
                        Needs pharmacist verification
                      </span>
                    )}
                  </div>

                  {(item.composition || item.genericName) && (
                    <p className="text-[11.5px] text-[#35515C] font-semibold">
                      Composition / Generic: {item.composition || item.genericName}
                    </p>
                  )}

                  {strengthLine && (
                    <p className="text-[11.5px] text-[#152C37] font-medium">{strengthLine}</p>
                  )}

                  {manufacturerDisplay && (
                    <p className="text-[11px] text-[#4C6771]">
                      <strong>Manufacturer:</strong> {manufacturerDisplay}
                    </p>
                  )}

                  <p className="text-xs text-[#152C37]">
                    <strong>Prescribed instructions / dose:</strong>{' '}
                    {item.originalInstructions ||
                      `${item.dosage} · ${item.frequency} · ${item.duration}`}
                  </p>

                  {activeUses[idx] && (
                    <p className="text-xs text-[#35515C] leading-relaxed">
                      <strong>General indications:</strong> {activeUses[idx]}
                    </p>
                  )}

                  {item.verificationReason && (
                    <p className="text-[11px] text-amber-900">{item.verificationReason}</p>
                  )}

                  {ref?.status === 'unavailable' && ref.reason && (
                    <p className="text-[10.5px] text-[#647C86]">
                      {ref.reason}
                    </p>
                  )}

                  {/* Compact Row Actions: Evidence Highlight + Add to Health Calendar */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {currentFile?.isImage && currentFile.previewUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvidenceIdx(idx);
                        }}
                        className="px-2 py-1 rounded-lg bg-[#F3FAFD] hover:bg-[#EAF6FB] border border-[#CFE4EC] text-[10.5px] font-bold text-[#07585E] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View in Rx</span>
                      </button>
                    )}
                    {onAddCalendarReminder && !item.needsPharmacistVerification && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCalendarDraftItem(item);
                          setCalDate(toLocalDateKey(new Date()));
                          setCalTime('09:00');
                          setCalConfirmed(false);
                        }}
                        className="px-2 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-200 text-[10.5px] font-bold text-violet-900 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarPlus className="w-3 h-3" />
                        <span>Add reminder</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-1.5">
                    <MedicineAvailabilityCard
                      medicineName={item.brandName || item.medicineName || item.genericName}
                      strength={item.strength}
                      onOpenHospitals={onOpenHospitals}
                    />
                  </div>
                </ScannerResultRow>
              );
            })}

            <div className="border-t border-[#DCEBF0] bg-[#F8FCFE] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4C6771]">
              <span>Never start, stop, alter, or self-inject a prescription medicine without your doctor or pharmacist.</span>
              {onOpenHospitals && (
                <button
                  type="button"
                  onClick={onOpenHospitals}
                  className="font-bold text-[#008B89] hover:underline cursor-pointer"
                >
                  Find nearby hospital / pharmacy
                </button>
              )}
            </div>
          </div>

          {/* Medicine Package Verification + Expiry / Batch / Barcode Scanner */}
          <PackageVerifierCard
            consentChecked={consentChecked}
            rxItems={result.items.map((it) => ({
              medicineName: it.medicineName,
              brandName: it.brandName,
              genericName: it.genericName,
              composition: it.composition || '',
              strength: it.strength,
              dosageForm: it.dosageForm,
            }))}
          />
        </div>
      )}

      {/* Explicit Confirmation Modal for Adding Medicine Reminder to Health Calendar */}
      {calendarDraftItem && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setCalendarDraftItem(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#CFE4EC] p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0B2336]">
                Confirm Medicine Reminder
              </h3>
              <button
                type="button"
                onClick={() => setCalendarDraftItem(null)}
                className="p-1 text-[#4C6771] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#35515C]">
              <strong>{calendarDraftItem.medicineName}</strong>{' '}
              {calendarDraftItem.strength ? `(${calendarDraftItem.strength})` : ''}
              <br />
              {calendarDraftItem.originalInstructions ||
                `${calendarDraftItem.dosage} · ${calendarDraftItem.frequency} · ${calendarDraftItem.duration}`}
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-[#35515C]">Start date</span>
                <input
                  type="date"
                  value={calDate}
                  onChange={(e) => setCalDate(e.target.value)}
                  className="w-full min-h-[38px] rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-2.5"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#35515C]">Time</span>
                <input
                  type="time"
                  value={calTime}
                  onChange={(e) => setCalTime(e.target.value)}
                  className="w-full min-h-[38px] rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-2.5"
                />
              </label>
            </div>
            <label className="flex items-start gap-2 rounded-xl bg-violet-50 border border-violet-200 p-2.5 cursor-pointer text-[11px] text-violet-950">
              <input
                type="checkbox"
                checked={calConfirmed}
                onChange={(e) => setCalConfirmed(e.target.checked)}
                className="mt-0.5 accent-violet-700"
              />
              <span>
                I confirm this medicine name, strength, and schedule match my doctor&apos;s verified prescription or pharmacist&apos;s guidance.
              </span>
            </label>
            <button
              type="button"
              disabled={!calConfirmed}
              onClick={() => {
                onAddCalendarReminder?.({
                  title: `${calendarDraftItem.medicineName}${calendarDraftItem.strength ? ` ${calendarDraftItem.strength}` : ''}`,
                  date: calDate,
                  time: calTime,
                  notes:
                    calendarDraftItem.originalInstructions ||
                    `${calendarDraftItem.dosage} · ${calendarDraftItem.frequency} · ${calendarDraftItem.duration}`,
                });
                setCalSavedBanner(`Reminder saved to Health Calendar for ${calendarDraftItem.medicineName}.`);
                setCalendarDraftItem(null);
              }}
              className="w-full min-h-[42px] rounded-xl bg-[#008B89] hover:bg-[#07585E] disabled:opacity-45 text-white text-xs font-extrabold cursor-pointer"
            >
              Save to Health Calendar
            </button>
          </div>
        </div>
      )}

      {/* Enlarge Image Modal (supports product photos with attribution & prescription zoom) */}
      {zoomedUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4 gap-3"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setZoomedUrl(null);
            setZoomedMeta(null);
          }}
        >
          <button
            type="button"
            onClick={() => {
              setZoomedUrl(null);
              setZoomedMeta(null);
            }}
            aria-label="Close zoom preview"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white text-[#152C37] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomedUrl}
            alt={zoomedMeta?.title || 'Enlarged preview'}
            className="max-w-full max-h-[80vh] object-contain rounded-xl bg-white p-2"
            onClick={(e) => e.stopPropagation()}
          />
          {zoomedMeta && (
            <div
              className="max-w-md w-full rounded-xl bg-white px-4 py-2.5 text-xs text-[#152C37] flex flex-wrap items-center justify-between gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <p className="font-bold text-[#0B2336]">{zoomedMeta.title}</p>
                <p className="text-[11px] text-[#4C6771]">
                  {[zoomedMeta.manufacturer, zoomedMeta.sourceName].filter(Boolean).join(' · ')}
                </p>
              </div>
              {zoomedMeta.sourceUrl && (
                <a
                  href={zoomedMeta.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#008B89] hover:underline"
                >
                  <span>Source label</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
