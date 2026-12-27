import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  RotateCcw,
  ShieldCheck,
  StopCircle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ScannerLanguageBar } from '../components/ScannerLanguageBar';
import { ScannerResultRow } from '../components/ScannerResultRow';
import { getScannerLanguage } from '../data/scannerLanguages';
import { PendingReportsAndPrepPanel } from '../components/journey/PendingReportsAndPrepPanel';
import { MedicalReportTimelinePanel } from '../components/journey/MedicalReportTimelinePanel';
import { MedicalCertificateOrganizerPanel } from '../components/journey/MedicalCertificateOrganizerPanel';
import { usePatientJourneyState } from '../services/patientJourneyStore';

type IllustrationTopic =
  | 'blood_glucose'
  | 'hemoglobin_rbc'
  | 'platelets'
  | 'wbc_immune'
  | 'thyroid'
  | 'kidneys'
  | 'liver'
  | 'heart_lipids'
  | 'urinary'
  | 'brain_head'
  | 'chest_lungs'
  | 'spine_back'
  | 'knee_joint'
  | 'bone_limb'
  | 'abdomen'
  | 'general_lab';

interface ReportRow {
  testName: string;
  value: string;
  unit: string;
  referenceRange: string;
  labFlag: string;
  isCritical: boolean;
  simpleExplanation: string;
  illustrationTopic: IllustrationTopic;
}

interface ReportScanResult {
  pagesProcessed: number;
  batchesProcessed: number;
  category: string;
  reportTitle: string;
  reportDate: string;
  imageQuality: 'good' | 'fair' | 'poor';
  qualityIssues: string[];
  conclusionPrinted: string;
  criticalAlertNote: string;
  results: ReportRow[];
}

interface SelectedUploadFile {
  id: string;
  file: File;
  name: string;
  mimeType: string;
  sizeLabel: string;
  previewUrl: string | null;
}

type ProcessingStage =
  | 'idle'
  | 'selected'
  | 'uploading'
  | 'reading'
  | 'extracting'
  | 'completed'
  | 'error';

interface ReportScannerScreenProps {
  onDocumentError?: (title: string, body: string) => void;
  onOpenHospitals?: () => void;
  onAddCalendarEvent?: (ev: {
    title: string;
    date: string;
    time?: string;
    category: 'followup' | 'appointment' | 'report_date' | 'test_prep';
    notes?: string;
  }) => void;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const ALLOWED_EXT = /\.(jpe?g|png|webp|pdf)$/i;
const MAX_FILES = 10;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const CLIENT_TIMEOUT_MS = 90_000;

/**
 * Per-row test-specific educational illustration mapping.
 * Never infers injuries or inserts test names/values not present in the uploaded document.
 */
const TOPIC_VISUALS: Record<IllustrationTopic, { src: string; caption: string }> = {
  blood_glucose: {
    src: '/src/assets/images/edu_glucose_meter_1798136605715.jpg',
    caption: 'Blood glucose meter',
  },
  hemoglobin_rbc: {
    src: '/src/assets/images/edu_red_blood_cells_1798136607142.jpg',
    caption: 'Red blood cells',
  },
  platelets: {
    src: '/src/assets/images/edu_platelets_microscopy_1798136607814.jpg',
    caption: 'Platelets microscopy',
  },
  wbc_immune: {
    src: '/src/assets/images/edu_wbc_immune_1798136610402.jpg',
    caption: 'White blood cells',
  },
  thyroid: {
    src: '/src/assets/images/organ_thyroid_anterior_1797784267642.jpg',
    caption: 'Thyroid gland',
  },
  kidneys: {
    src: '/src/assets/images/organ_kidneys_cutaway_1797784236810.jpg',
    caption: 'Kidneys anatomy',
  },
  liver: {
    src: '/src/assets/images/organ_liver_cutaway_1797784212446.jpg',
    caption: 'Liver anatomy',
  },
  heart_lipids: {
    src: '/src/assets/images/organ_heart_cutaway_1797784208741.jpg',
    caption: 'Heart & circulation',
  },
  urinary: {
    src: '/src/assets/images/organ_bladder_cutaway_1797784266381.jpg',
    caption: 'Urinary tract',
  },
  brain_head: {
    src: '/src/assets/images/organ_brain_cutaway_1797784207658.jpg',
    caption: 'Brain & head',
  },
  chest_lungs: {
    src: '/src/assets/images/organ_lungs_cutaway_1797784210116.jpg',
    caption: 'Lungs & airways',
  },
  spine_back: {
    src: '/src/assets/images/atlas/body_skeleton_back.png',
    caption: 'Spine anatomy',
  },
  knee_joint: {
    src: '/src/assets/images/atlas_knee_right_1798140102967.jpg',
    caption: 'Knee joint (educational reference)',
  },
  bone_limb: {
    src: '/src/assets/images/body_skeleton_realistic_1797786307589.jpg',
    caption: 'Skeletal system',
  },
  abdomen: {
    src: '/src/assets/images/region_abdomen_realistic_1798031420019.jpg',
    caption: 'Abdominal anatomy',
  },
  general_lab: {
    src: '/src/assets/images/bg_report_lab_1798126399074.jpg',
    caption: 'Laboratory reference',
  },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const STAGE_LABEL: Record<ProcessingStage, string> = {
  idle: '',
  selected: 'File selected',
  uploading: 'Uploading document…',
  reading: 'Reading report pages…',
  extracting: 'Extracting test results…',
  completed: 'Scan completed',
  error: 'Scan failed',
};

export const ReportScannerScreen: React.FC<ReportScannerScreenProps> = ({
  onDocumentError,
  onOpenHospitals,
  onAddCalendarEvent,
}) => {
  const [reportTab, setReportTab] = useState<'scan' | 'pending' | 'timeline' | 'certificates'>('scan');
  const { db, activeProfileId, mutate } = usePatientJourneyState();
  const [consentChecked, setConsentChecked] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>([]);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [stage, setStage] = useState<ProcessingStage>('idle');
  const [fileError, setFileError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [result, setResult] = useState<ReportScanResult | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [zoomedFile, setZoomedFile] = useState<SelectedUploadFile | null>(null);

  // Translation & Read Aloud
  const [language, setLanguage] = useState('en');
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [translatedExplanations, setTranslatedExplanations] = useState<Record<string, string[]>>({});
  const [translatedConclusion, setTranslatedConclusion] = useState<Record<string, string>>({});

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stageTimersRef = useRef<number[]>([]);

  const clearStageTimers = () => {
    for (const id of stageTimersRef.current) window.clearTimeout(id);
    stageTimersRef.current = [];
  };

  const revokeUrls = (list: SelectedUploadFile[]) => {
    for (const f of list) {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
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
    setScanError(null);
    setTranslatedExplanations({});
    setTranslatedConclusion({});
    setTranslationError(null);
    setLanguage('en');
    setShowOriginal(false);
  };

  const handleFilesSelected = (fileList: FileList | null, append = false) => {
    if (!fileList || fileList.length === 0) return;
    setFileError(null);
    setScanError(null);

    if (!consentChecked) {
      setFileError(
        'Patient privacy consent is required before uploading a medical report. Please tick the consent box first.'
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
      prepared.push({
        id: `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
        sizeLabel: formatBytes(file.size),
        previewUrl,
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

  const handleRemoveFile = (id: string) => {
    setSelectedFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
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

  const handleScanReport = async () => {
    if (!consentChecked) {
      setScanError('Patient privacy consent is required before scanning a medical report.');
      return;
    }
    if (selectedFiles.length === 0) {
      setScanError('Please select a medical report PDF or image first.');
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
        formData.append('files', item.file, item.name);
      }

      const resp = await fetch('/api/reports/scan', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const msg = data?.error || `Scan failed (HTTP ${resp.status}).`;
        setStage('error');
        setScanError(msg);
        onDocumentError?.('Report scan failed', msg);
        return;
      }

      const rows: ReportRow[] = Array.isArray(data?.results)
        ? data.results.map((r: Record<string, unknown>) => {
            const rawTopic = String(r.illustrationTopic ?? 'general_lab');
            const topic = (rawTopic in TOPIC_VISUALS ? rawTopic : 'general_lab') as IllustrationTopic;
            return {
              testName: String(r.testName ?? ''),
              value: String(r.value ?? ''),
              unit: String(r.unit ?? ''),
              referenceRange: String(r.referenceRange ?? ''),
              labFlag: String(r.labFlag ?? ''),
              isCritical: Boolean(r.isCritical),
              simpleExplanation: String(r.simpleExplanation ?? ''),
              illustrationTopic: topic,
            };
          })
        : [];

      const conclusion = String(data?.conclusionPrinted || '');
      if (rows.length === 0 && !conclusion) {
        const msg = 'No readable test results were extracted from this report.';
        setStage('error');
        setScanError(msg);
        onDocumentError?.('Report scan failed', msg);
        return;
      }

      setResult({
        pagesProcessed: Number(data.pagesProcessed || selectedFiles.length),
        batchesProcessed: Number(data.batchesProcessed || 1),
        category: String(data.category || 'other'),
        reportTitle: String(data.reportTitle || 'Uploaded Medical Report'),
        reportDate: String(data.reportDate || ''),
        imageQuality: data.imageQuality || 'fair',
        qualityIssues: Array.isArray(data.qualityIssues) ? data.qualityIssues : [],
        conclusionPrinted: conclusion,
        criticalAlertNote: String(data.criticalAlertNote || ''),
        results: rows,
      });
      setStage('completed');
    } catch (err) {
      const isAbort = (err as Error)?.name === 'AbortError';
      const timedOut = controller.signal.reason === 'timeout';
      const msg = timedOut
        ? 'The report scan timed out. Try fewer pages or a clearer scan.'
        : isAbort
          ? 'Scan cancelled.'
          : 'Network error while uploading the report. Please check your connection and retry.';
      setStage(isAbort && !timedOut ? 'selected' : 'error');
      setScanError(msg);
      if (!isAbort || timedOut) onDocumentError?.('Report scan failed', msg);
    } finally {
      window.clearTimeout(timeoutId);
      clearStageTimers();
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const handleLanguageChange = useCallback(
    async (nextCode: string) => {
      setLanguage(nextCode);
      setTranslationError(null);
      if (!result || nextCode === 'en') return;
      if (translatedExplanations[nextCode]) return;

      const rowExplanations = result.results.map(
        (r) => r.simpleExplanation || 'Consult your doctor to interpret this value.'
      );
      const payload = result.conclusionPrinted
        ? [result.conclusionPrinted, ...rowExplanations]
        : rowExplanations;

      setTranslating(true);
      try {
        const resp = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetLanguage: nextCode, texts: payload }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !Array.isArray(data?.translations)) {
          setTranslationError(
            data?.error || 'Translation unavailable. Showing original English explanations.'
          );
          return;
        }
        if (result.conclusionPrinted) {
          setTranslatedConclusion((prev) => ({
            ...prev,
            [nextCode]: String(data.translations[0] ?? ''),
          }));
          setTranslatedExplanations((prev) => ({
            ...prev,
            [nextCode]: data.translations.slice(1).map(String),
          }));
        } else {
          setTranslatedExplanations((prev) => ({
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
    [result, translatedExplanations]
  );

  const activeExplanations = useMemo(() => {
    if (!result) return [];
    if (language !== 'en' && translatedExplanations[language]) {
      return translatedExplanations[language];
    }
    return result.results.map((r) => r.simpleExplanation);
  }, [result, language, translatedExplanations]);

  const activeConclusion = useMemo(() => {
    if (!result) return '';
    if (language !== 'en' && translatedConclusion[language]) {
      return translatedConclusion[language];
    }
    return result.conclusionPrinted;
  }, [result, language, translatedConclusion]);

  const hasCriticalRow = useMemo(
    () => Boolean(result && (result.criticalAlertNote || result.results.some((r) => r.isCritical))),
    [result]
  );

  const speechText = useMemo(() => {
    if (!result) return '';
    return result.results
      .map(
        (row, idx) =>
          `${row.testName}: ${row.value} ${row.unit}. ${activeExplanations[idx] || ''}`
      )
      .join(' ');
  }, [result, activeExplanations]);

  const isBusy = stage === 'uploading' || stage === 'reading' || stage === 'extracting';
  const activeLangMeta = getScannerLanguage(language);
  const currentFile = selectedFiles[activePreviewIdx];

  return (
    <div className="space-y-4">
      {/* Bright Photographic Banner Header matching reference design */}
      <div className="relative rounded-3xl overflow-hidden border border-[#CFE4EC] shadow-xs bg-white min-h-[124px] sm:min-h-[146px] flex items-center">
        <img
          src="/src/assets/images/bg_report_lab_1798126399074.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/75 to-white/10" />
        <div className="relative z-10 w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-lg">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2336] tracking-tight">
              Medical Report Scan
            </h1>
            <p className="text-xs sm:text-sm text-[#244353] mt-1 font-medium">
              Extracts key test parameters from your medical report and explains them in simple terms.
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

      {/* Mode Switcher: Scan Report, Pending & Prep, Compare Reports, Certificates */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Medical report tools"
      >
        {(
          [
            { id: 'scan', label: 'Scan Report' },
            { id: 'pending', label: 'Pending & Prep' },
            { id: 'timeline', label: 'Compare Reports' },
            { id: 'certificates', label: 'Certificates' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={reportTab === t.id}
            onClick={() => setReportTab(t.id)}
            className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
              reportTab === t.id
                ? 'bg-[#008B89] border-[#008B89] text-white'
                : 'bg-white border-[#D2E8EE] text-[#152C37] hover:bg-[#EAF6FB]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {reportTab === 'pending' && (
        <PendingReportsAndPrepPanel onAddCalendarEvent={onAddCalendarEvent} />
      )}
      {reportTab === 'timeline' && <MedicalReportTimelinePanel />}
      {reportTab === 'certificates' && (
        <MedicalCertificateOrganizerPanel
          db={db}
          activeProfileId={activeProfileId}
          onMutate={mutate}
        />
      )}

      {reportTab === 'scan' && (
        <>

      {/* Hidden inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files, selectedFiles.length > 0);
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
          handleFilesSelected(e.target.files, false);
          e.target.value = '';
        }}
      />

      {/* Upload & Mandatory Consent */}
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
            <strong>Patient privacy consent (required):</strong> I consent to send this medical report securely to the server for temporary OCR extraction only (stateless, not stored or used for training).
          </span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Take Report Photo</span>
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
          Accepts text-based or scanned multi-page PDFs, JPG, JPEG, PNG, and WebP up to 15 MB per file. Only printed reference ranges from your document are shown.
        </p>

        {fileError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{fileError}</span>
          </div>
        )}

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

            <div className="flex flex-wrap gap-2.5">
              {selectedFiles.map((f, idx) => (
                <div
                  key={f.id}
                  className={`relative rounded-xl border p-2 w-36 bg-[#F8FCFE] space-y-1 ${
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
                    onClick={() => {
                      setActivePreviewIdx(idx);
                      if (f.previewUrl && f.mimeType !== 'application/pdf') setZoomedFile(f);
                    }}
                    className="w-full h-20 rounded-lg overflow-hidden bg-white flex items-center justify-center cursor-pointer"
                  >
                    {f.mimeType === 'application/pdf' ? (
                      <div className="flex flex-col items-center text-[#008B89] gap-1">
                        <FileText className="w-7 h-7" />
                        <span className="text-[10px] font-bold">PDF Report</span>
                      </div>
                    ) : f.previewUrl ? (
                      <img src={f.previewUrl} alt={f.name} className="w-full h-full object-contain" />
                    ) : null}
                  </button>
                  <p className="text-[10px] font-bold text-[#152C37] truncate" title={f.name}>
                    {f.name}
                  </p>
                  <p className="text-[9.5px] text-[#647C86]">{f.sizeLabel}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isBusy ? (
                <button
                  type="button"
                  onClick={handleScanReport}
                  disabled={!consentChecked}
                  className="min-h-[44px] px-5 rounded-xl bg-[#07585E] hover:bg-[#054348] text-white text-sm font-extrabold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {stage === 'error' ? <RotateCcw className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                  <span>{stage === 'error' ? 'Retry Scan' : 'Scan Report'}</span>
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
              {currentFile && (
                <button
                  type="button"
                  onClick={() => setShowOriginal((v) => !v)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-xs font-bold hover:bg-[#F3FAFD] cursor-pointer"
                >
                  {showOriginal ? 'Hide preview' : 'Preview document'}
                </button>
              )}
            </div>

            {showOriginal && currentFile?.previewUrl && (
              <div className="rounded-xl border border-[#DCEBF0] bg-[#F8FCFE] p-2">
                {currentFile.mimeType === 'application/pdf' ? (
                  <iframe
                    title={currentFile.name}
                    src={currentFile.previewUrl}
                    className="w-full h-72 rounded-lg bg-white"
                  />
                ) : (
                  <img
                    src={currentFile.previewUrl}
                    alt={currentFile.name}
                    className="w-full max-h-80 object-contain rounded-lg bg-white"
                  />
                )}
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
                onClick={handleScanReport}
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

          {hasCriticalRow && (
            <div className="rounded-2xl bg-red-50 border-2 border-red-400 px-4 py-3 flex items-start gap-3 text-red-950">
              <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs leading-relaxed">
                <strong className="text-sm block text-red-900">
                  Critical / urgent flag reported by the laboratory
                </strong>
                <p>
                  {result.criticalAlertNote ||
                    'One or more rows were explicitly marked critical or urgent on the original report. Please contact a physician promptly.'}
                </p>
                {onOpenHospitals && (
                  <button
                    type="button"
                    onClick={onOpenHospitals}
                    className="mt-1 inline-flex items-center px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Find Nearby Hospitals
                  </button>
                )}
              </div>
            </div>
          )}

          <div
            className="rounded-2xl bg-white border border-[#CFE4EC] shadow-xs overflow-hidden"
            dir={activeLangMeta.rtl ? 'rtl' : 'ltr'}
          >
            {/* Unified Header Row (75% / 25%) */}
            <div
              className="bg-[#DCF0F2] px-3 sm:px-4 py-2.5 grid items-center gap-3 sm:gap-4 text-xs sm:text-sm font-extrabold text-[#0B2336]"
              style={{ gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 1fr)' }}
            >
              <div>
                Test &amp; Extracted Details
                <span className="ml-2 text-[10.5px] font-semibold text-[#35515C]">
                  ({result.reportTitle}
                  {result.reportDate ? ` · ${result.reportDate}` : ''} · {result.pagesProcessed} page{result.pagesProcessed > 1 ? 's' : ''})
                </span>
              </div>
              <div className="text-right sm:text-center">Reference (Educational)</div>
            </div>

            {result.imageQuality !== 'good' && (
              <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-[11.5px] text-amber-950">
                <strong className="capitalize">Document readability: {result.imageQuality}.</strong>{' '}
                {result.qualityIssues.join(' · ') || 'Verify every number against the printed report.'}
              </div>
            )}

            {result.results.map((row, idx) => {
              const visual = TOPIC_VISUALS[row.illustrationTopic] ?? TOPIC_VISUALS.general_lab;
              return (
                <ScannerResultRow
                  key={`${row.testName}-${idx}`}
                  accentTone={row.isCritical ? 'red' : row.labFlag ? 'amber' : 'teal'}
                  rowHighlightClass={row.isCritical ? 'bg-red-50/45' : 'bg-white'}
                  imageSrc={visual.src}
                  imageAlt={`${visual.caption} — educational reference, not a patient scan`}
                  imageBadge="Educational reference – not a patient scan"
                  imageCaption={visual.caption}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-extrabold text-[#0B2336]">
                      {row.testName}
                    </h2>
                    {row.labFlag && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                          row.isCritical
                            ? 'bg-red-600 text-white'
                            : 'bg-[#EAF6FB] text-[#07585E]'
                        }`}
                      >
                        {row.labFlag}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#152C37] font-semibold tabular-nums">
                    <strong>{row.value}{row.unit ? ` ${row.unit}` : ''}</strong>
                    <span className="text-[#4C6771] font-normal">
                      {' · '}Range: {row.referenceRange || 'Unavailable'}
                    </span>
                  </p>
                  {activeExplanations[idx] && (
                    <p className="text-xs text-[#35515C] leading-relaxed">
                      <strong>Explanation:</strong> {activeExplanations[idx]}
                    </p>
                  )}
                </ScannerResultRow>
              );
            })}

            {activeConclusion && (
              <div className="border-t border-[#DCEBF0] bg-[#EAF6FB]/65 px-4 py-3 text-xs text-[#152C37] space-y-1">
                <strong className="text-[#07585E] block">Printed Lab / Radiology Conclusion</strong>
                <p className="leading-relaxed">{activeConclusion}</p>
              </div>
            )}

            <div className="border-t border-[#DCEBF0] bg-[#F8FCFE] px-4 py-2.5 text-[11px] text-[#4C6771] leading-relaxed">
              Normal values do not rule out illness, and abnormal flags do not confirm a diagnosis or injury. Always discuss reports with a qualified clinician.
            </div>
          </div>
        </div>
      )}

      {zoomedFile?.previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedFile(null)}
        >
          <button
            type="button"
            onClick={() => setZoomedFile(null)}
            aria-label="Close zoom preview"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white text-[#152C37] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomedFile.previewUrl}
            alt={zoomedFile.name}
            className="max-w-full max-h-[90vh] object-contain rounded-xl bg-white"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
        </>
      )}
    </div>
  );
};
