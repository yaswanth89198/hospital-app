import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  Camera,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  Image as ImageIcon,
  Info,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import { BODY_REGIONS, REGION_MAP } from '../anatomy';
import { resolveAnatomyAsset } from '../anatomy/assetManifest';
import { getBodyRegionDetailProfile } from '../data/bodyRegionDetails';
import { DoctorVisitBriefPanel } from '../components/journey/DoctorVisitBriefPanel';
import { PrescribedMedicineInfoSection } from '../components/PrescribedMedicineInfoSection';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import {
  buildScanSummaryRef,
  matchRegionIdFromText,
} from '../services/verifiedPrescriptionStore';
import type { ScanToOpContext } from '../services/types';
import type { AppLocale, LocalizedStrings } from '../locales/strings';

interface ScanScreenProps {
  strings: LocalizedStrings;
  locale: AppLocale;
  onChangeLanguage: (next: AppLocale) => void;
  onExploreRegion: (regionId: string) => void;
  onOpenSos: () => void;
  onOpenSkinCare: () => void;
  onOpenPrescriptionScanner?: () => void;
  onViewInPharmacy?: (medicineName: string) => void;
  onFindHospitals?: () => void;
  onFindHospitalsWithContext?: (context: ScanToOpContext) => void;
  onCreateQuickOp?: (context?: ScanToOpContext) => void;
  onReportEmergency?: (regionName: string, flagLabel: string) => void;
}

type ScanStatus = 'Visible finding' | 'No obvious visible abnormality' | 'Unable to assess';
type ComparisonTopic =
  | 'none'
  | 'skin_surface'
  | 'bone_reference'
  | 'musculoskeletal'
  | 'nerve_pathway';

interface HighlightBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface GeminiScanResult {
  mode: 'gemini' | 'unavailable';
  status: ScanStatus;
  bodyRegion: string;
  specificLocation: string;
  observableChanges: string[];
  summary: string;
  uncertaintyNote: string;
  highlightBox: HighlightBox | null;
  isUrgent: boolean;
  recommendedSpecialist: string;
  careGuidance: string[];
  safetyQuestions: string[];
  comparisonTopic: ComparisonTopic;
  relevantMedicineIds: string[];
}

export const ScanScreen: React.FC<ScanScreenProps> = ({
  strings,
  locale,
  onChangeLanguage,
  onExploreRegion,
  onOpenSos,
  onOpenSkinCare,
  onOpenPrescriptionScanner,
  onViewInPharmacy,
  onFindHospitals,
  onFindHospitalsWithContext,
  onCreateQuickOp,
  onReportEmergency,
}) => {
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<GeminiScanResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [visitBriefOpen, setVisitBriefOpen] = useState(false);

  // User-verified region & reported symptoms for the consolidated result and Hospital → OP handoff
  const [selectedRegionId, setSelectedRegionId] = useState<string>('knee_right');
  const [reportedSymptoms, setReportedSymptoms] = useState<string>('');
  const [scanSummaryRef, setScanSummaryRef] = useState<string>('');
  const [saveRefConsent, setSaveRefConsent] = useState<boolean>(true);

  // Optional live camera modal (uses getUserMedia only on explicit tap)
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const stopLiveCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLiveCameraOpen(false);
    setCameraError(null);
  };

  const openLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setLiveCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError('Live camera unavailable or declined. You can capture or upload a photo below.');
      cameraInputRef.current?.click();
    }
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement('canvas');
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setPhotoDataUrl(dataUrl);
    setResult(null);
    setErrorMsg(null);
    stopLiveCamera();
  };

  const handleFilePicked = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a JPEG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Please choose an image smaller than 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setResult(null);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    stopLiveCamera();
    setPhotoDataUrl(null);
    setResult(null);
    setErrorMsg(null);
    setConsent(false);
    setReportedSymptoms('');
    setScanSummaryRef('');
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if (!photoDataUrl) {
      setErrorMsg('Capture or upload a photo first.');
      return;
    }
    if (!consent) {
      setErrorMsg('Please confirm your consent before sending this photo for cloud vision analysis.');
      return;
    }
    setAnalyzing(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/scan/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: photoDataUrl,
          consent: true,
        }),
      });
      const data = (await resp.json()) as GeminiScanResult;
      setResult(data);

      const matchedRegionId = matchRegionIdFromText(data.bodyRegion || '', data.specificLocation || '');
      setSelectedRegionId(matchedRegionId);
      setScanSummaryRef(buildScanSummaryRef(matchedRegionId));
      if (!reportedSymptoms.trim() && data.observableChanges?.length) {
        setReportedSymptoms(data.observableChanges.slice(0, 2).join('; '));
      } else if (!reportedSymptoms.trim() && data.bodyRegion) {
        setReportedSymptoms(`Visible concern noted near ${data.bodyRegion}`);
      }

      if (data.isUrgent && onReportEmergency) {
        onReportEmergency(
          data.bodyRegion || 'Visible area',
          'Urgent visual finding reported — call 112 if severe'
        );
      }
    } catch {
      setErrorMsg(
        'Could not reach the photo analysis service right now. Please check your connection and try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const selectedRegion = useMemo(
    () => REGION_MAP[selectedRegionId] || REGION_MAP['knee_right'] || BODY_REGIONS[0],
    [selectedRegionId]
  );

  const regionAnatomyAsset = useMemo(
    () =>
      resolveAnatomyAsset({
        regionId: selectedRegion?.id || selectedRegionId,
        layer: 'overview',
        orientation: 'front',
      }),
    [selectedRegion, selectedRegionId]
  );

  const regionDetail = useMemo(
    () => getBodyRegionDetailProfile(selectedRegion?.id || selectedRegionId),
    [selectedRegion, selectedRegionId]
  );

  const regionSkinStructures = useMemo(
    () => selectedRegion?.layers?.skin ?? [],
    [selectedRegion]
  );

  const regionOrganStructures = useMemo(
    () => selectedRegion?.layers?.organs ?? [],
    [selectedRegion]
  );

  const buildCurrentScanContext = (): ScanToOpContext => ({
    regionId: selectedRegion?.id || selectedRegionId,
    regionName: selectedRegion?.name || result?.bodyRegion || 'Selected body region',
    reportedSymptoms:
      reportedSymptoms.trim() ||
      (result?.observableChanges?.length ? result.observableChanges.join('; ') : '') ||
      result?.summary ||
      `Concern reported near ${selectedRegion?.name || 'selected region'}`,
    scanSummaryRef: scanSummaryRef || buildScanSummaryRef(selectedRegionId),
    observableSummary: result?.observableChanges?.join('; ') || result?.summary || undefined,
    suggestedDepartment: result?.recommendedSpecialist || undefined,
    isUrgent: Boolean(result?.isUrgent),
    consentToSave: saveRefConsent,
    createdAt: new Date().toISOString(),
  });

  const handleFindNearbyHospitals = () => {
    const ctx = buildCurrentScanContext();
    if (onFindHospitalsWithContext) {
      onFindHospitalsWithContext(ctx);
      return;
    }
    onFindHospitals?.();
  };

  const statusBadgeClass =
    result?.status === 'Visible finding'
      ? result.isUrgent
        ? 'bg-red-100 text-red-800 border-red-300'
        : 'bg-amber-100 text-amber-900 border-amber-300'
      : result?.status === 'No obvious visible abnormality'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
      : 'bg-slate-100 text-slate-800 border-slate-300';

  return (
    <div className={`space-y-4 mx-auto ${result ? 'max-w-5xl' : 'max-w-3xl'}`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37]">
            {strings.scanTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#4C6771] mt-0.5">
            Capture or upload a clear photo for surface review alongside educational anatomy and your uploaded prescriptions. Not a medical diagnosis.
          </p>
        </div>
        {(photoDataUrl || result) && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-xl bg-white border border-[#D2E8EE] text-xs font-semibold text-[#4C6771] hover:text-[#152C37] cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>New scan</span>
          </button>
        )}
      </div>

      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => handleFilePicked(e.target.files?.[0])}
        aria-label="Capture photo using camera"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => handleFilePicked(e.target.files?.[0])}
        aria-label="Upload photo from device"
      />

      {/* Capture & Consent Card */}
      {!result && (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 sm:p-5 space-y-4">
          {/* Preview / empty drop stage */}
          <div className="relative aspect-[16/10] w-full rounded-xl bg-[#F3FAFD] overflow-hidden flex items-center justify-center border border-[#D2E8EE]">
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt="Selected photo ready for consented surface review"
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="text-center p-6 text-[#152C37] space-y-1.5">
                <div className="w-12 h-12 rounded-2xl bg-[#DFF3F2] text-[#008B89] flex items-center justify-center mx-auto">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold">Capture or upload a clear photo</p>
                <p className="text-xs text-[#4C6771] max-w-sm mx-auto">
                  Use bright, even lighting. Focus on the visible area (for example a knee, finger, joint, or patch of skin).
                </p>
              </div>
            )}
          </div>

          {/* Optional region & symptoms before analysis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="scan-pre-region" className="block text-xs font-bold text-[#152C37] mb-1">
                Affected body region (optional)
              </label>
              <select
                id="scan-pre-region"
                value={selectedRegionId}
                onChange={(e) => setSelectedRegionId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs font-semibold text-[#152C37]"
              >
                {BODY_REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="scan-pre-symptoms" className="block text-xs font-bold text-[#152C37] mb-1">
                Your symptoms (optional)
              </label>
              <input
                id="scan-pre-symptoms"
                type="text"
                value={reportedSymptoms}
                onChange={(e) => setReportedSymptoms(e.target.value)}
                placeholder="e.g. swelling, mild redness, soreness when bending"
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs text-[#152C37]"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void openLiveCamera()}
              className="min-h-[46px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#07585E] cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{strings.camera}</span>
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[46px] px-4 rounded-xl bg-white border border-[#008B89]/40 text-[#07585E] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#DFF3F2] cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
              <span>Upload photo</span>
            </button>
          </div>

          {cameraError && (
            <p className="text-xs text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B]/35 rounded-xl px-3 py-2">
              {cameraError}
            </p>
          )}

          {/* Explicit privacy consent before cloud analysis */}
          <label className="flex items-start gap-2.5 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3.5 text-xs text-[#152C37] cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#008B89] shrink-0"
            />
            <span className="leading-relaxed">
              <strong>Privacy consent:</strong> I agree to send this photo once to server-side Gemini vision to review visible surface features only. Photos are processed statelessly (<code>store: false</code>) and are not saved or shared.
            </span>
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#FEE2E2] border border-[#DC2626]/35 px-3.5 py-2.5 text-xs font-semibold text-[#991B1B] flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!photoDataUrl || !consent || analyzing}
            onClick={() => void handleAnalyze()}
            className="w-full min-h-[48px] rounded-xl bg-[#07585E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#008B89] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition"
          >
            {analyzing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Analyzing visible surface features…</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Analyze photo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setVisitBriefOpen(true)}
            className="w-full min-h-[44px] rounded-xl bg-white border border-[#008B89] text-[#07585E] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#EAF6FB] cursor-pointer transition"
          >
            <ClipboardList className="w-4 h-4 text-[#008B89]" />
            <span>Create Doctor Visit Brief</span>
          </button>

          <p className="text-[11px] text-[#4C6771] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#008B89] shrink-0" />
            <span>
              Ordinary photos cannot detect internal injuries, fractures, torn ligaments, or internal bleeding. For emergencies, call <strong>112</strong> immediately.
            </span>
          </p>
        </div>
      )}

      <DoctorVisitBriefPanel
        open={visitBriefOpen}
        initialSymptoms={reportedSymptoms || result?.summary || ''}
        onClose={() => setVisitBriefOpen(false)}
      />

      {/* CONSOLIDATED SINGLE-PAGE TWO-COLUMN RESULT */}
      {result && (
        <div className="space-y-5">
          {/* Urgent Emergency Priority Banner */}
          {result.isUrgent && (
            <div
              role="alert"
              className="rounded-2xl bg-[#FEE2E2] border-2 border-[#DC2626] p-4 space-y-2.5 text-[#7F1D1D]"
            >
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-[#DC2626]" />
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold">
                    Urgent visual warning detected — seek immediate medical care
                  </h2>
                  <p className="text-xs mt-0.5 leading-relaxed">
                    Prioritize emergency services and hospital evaluation right away rather than OP forms.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="tel:112"
                  className="min-h-[42px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>{strings.callEmergency112}</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenSos}
                  className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#DC2626]/40 text-[#991B1B] text-xs font-bold cursor-pointer"
                >
                  Open SOS
                </button>
                <button
                  type="button"
                  onClick={handleFindNearbyHospitals}
                  className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#DC2626]/40 text-[#991B1B] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{strings.scanFindHospitals}</span>
                </button>
              </div>
            </div>
          )}

          {/* Main Consolidated Two-Column Card */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs overflow-hidden">
            {/* Status Header Strip with inline Language Switcher */}
            <div className="px-4 py-3 sm:px-5 border-b border-[#DCEEF3] bg-[#F3FAFD] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-extrabold border inline-flex items-center gap-1.5 ${statusBadgeClass}`}>
                  {result.status === 'No obvious visible abnormality' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : result.status === 'Visible finding' ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : (
                    <HelpCircle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {result.status === 'No obvious visible abnormality'
                      ? strings.scanNoObviousAbnormality
                      : result.status === 'Unable to assess'
                      ? 'Uncertain result — clearer photo needed'
                      : result.status}
                  </span>
                </span>
                {scanSummaryRef && (
                  <span className="text-[11px] font-mono font-bold text-[#07585E] bg-white border border-[#D2E8EE] px-2.5 py-0.5 rounded-lg">
                    Ref: {scanSummaryRef}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <LanguageSwitcher
                  locale={locale}
                  onChange={onChangeLanguage}
                  compact
                  ariaLabel="Translate scan result"
                />
                <span className="hidden sm:inline text-[11px] font-medium text-[#4C6771]">
                  {result.mode === 'gemini' ? 'Gemini vision · not retained' : 'Service unavailable'}
                </span>
              </div>
            </div>

            {result.status === 'Unable to assess' && (
              <div className="mx-4 mt-4 sm:mx-5 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/45 p-3.5 text-xs text-[#78350F] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                  <span>{strings.scanUnclearRequest}</span>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[36px] px-3 rounded-lg bg-[#92400E] text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Retake / Upload clearer photo
                </button>
              </div>
            )}

            {result.status === 'No obvious visible abnormality' && (
              <div className="mx-4 mt-4 sm:mx-5 rounded-xl bg-[#ECFDF5] border border-[#10B981]/35 p-3.5 text-xs text-[#065F46] space-y-0.5">
                <p className="font-extrabold">{strings.scanNoObviousAbnormality}</p>
                <p className="leading-relaxed">
                  This does not confirm you are completely healthy. If you have pain, discomfort, or other symptoms, seek medical evaluation.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#DCEEF3]">
              {/* LEFT SIDE: Original photo, affected region selector, educational anatomy illustration & layers */}
              <div className="lg:col-span-6 p-4 sm:p-5 space-y-4 bg-[#FAFCFE]">
                {/* Original Uploaded Body Photo */}
                {photoDataUrl && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#07585E]">
                      Original uploaded body photo
                    </div>
                    <div className="rounded-xl border border-[#D2E8EE] bg-white p-2 flex justify-center">
                      <div className="relative inline-block max-w-full rounded-lg overflow-hidden">
                        <img
                          src={photoDataUrl}
                          alt="Original uploaded body photo"
                          className="block max-h-[260px] w-auto object-contain"
                        />
                        {result.status === 'Visible finding' && result.highlightBox && (
                          <div
                            style={{
                              left: `${result.highlightBox.x}%`,
                              top: `${result.highlightBox.y}%`,
                              width: `${result.highlightBox.width}%`,
                              height: `${result.highlightBox.height}%`,
                            }}
                            className="absolute border-[3px] border-[#E53E3E] bg-[#E53E3E]/15 rounded-lg pointer-events-none shadow-[0_0_0_2px_rgba(255,255,255,0.85)]"
                            aria-label={`Highlighted visible finding on ${result.specificLocation}`}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* User-Selected Affected Region */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="result-region-select"
                      className="text-[11px] font-bold uppercase tracking-wider text-[#07585E]"
                    >
                      User-selected affected region
                    </label>
                    <button
                      type="button"
                      onClick={() => onExploreRegion(selectedRegion?.id || selectedRegionId)}
                      className="text-[11px] font-bold text-[#008B89] hover:underline cursor-pointer"
                    >
                      Open in Anatomy
                    </button>
                  </div>
                  <select
                    id="result-region-select"
                    value={selectedRegionId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedRegionId(nextId);
                      setScanSummaryRef(buildScanSummaryRef(nextId));
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-white border border-[#D2E8EE] px-3 text-xs font-bold text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
                  >
                    {BODY_REGIONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Educational Anatomical Illustration of That Region */}
                <div className="rounded-xl border border-[#D2E8EE] bg-white overflow-hidden">
                  <div className="px-3 py-2 bg-[#DFF3F2] border-b border-[#BFE4E2] flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-extrabold text-[#07585E]">
                      {selectedRegion?.name || 'Selected Region'} — Educational Reference
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white border border-[#008B89]/25 text-[10px] font-bold text-[#07585E]">
                      Not Patient Anatomy
                    </span>
                  </div>
                  {regionAnatomyAsset.asset?.src ? (
                    <div className="p-3 bg-white flex flex-col items-center">
                      <img
                        src={regionAnatomyAsset.asset.src}
                        alt={regionAnatomyAsset.asset.alt || `${selectedRegion?.name} educational illustration`}
                        className="max-h-52 w-auto rounded-lg object-contain"
                      />
                      <p className="text-[10.5px] text-[#4C6771] text-center mt-2 leading-snug">
                        Educational anatomical illustration of a healthy {selectedRegion?.shortLabel?.toLowerCase() || 'region'} for reference only. Ordinary photos cannot show internal injury.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs text-[#4C6771]">
                      Regional educational illustration unavailable for this view.
                    </div>
                  )}
                </div>

                {/* Relevant Bones, Muscles, Nerves, Skin & Organs */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#07585E]">
                    Relevant regional anatomy
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-white border border-[#DCEEF3] p-2.5 space-y-1">
                      <div className="font-extrabold text-[#07585E]">Bones</div>
                      {regionDetail.bonesAndFunctions.length > 0 ? (
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#4C6771]">
                          {regionDetail.bonesAndFunctions.slice(0, 4).map((b) => (
                            <li key={b.name}>
                              <span className="font-semibold text-[#152C37]">{b.name}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[#647C86]">No primary bones catalogued here.</p>
                      )}
                    </div>

                    <div className="rounded-xl bg-white border border-[#DCEEF3] p-2.5 space-y-1">
                      <div className="font-extrabold text-[#07585E]">Muscles &amp; Soft Tissue</div>
                      {regionDetail.musclesAndSoftTissues.length > 0 ? (
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#4C6771]">
                          {regionDetail.musclesAndSoftTissues.slice(0, 4).map((m) => (
                            <li key={m.name}>
                              <span className="font-semibold text-[#152C37]">{m.name}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[#647C86]">No primary muscles catalogued here.</p>
                      )}
                    </div>

                    <div className="rounded-xl bg-white border border-[#DCEEF3] p-2.5 space-y-1">
                      <div className="font-extrabold text-[#07585E]">Nerves</div>
                      {regionDetail.nerves.length > 0 ? (
                        <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#4C6771]">
                          {regionDetail.nerves.slice(0, 4).map((n) => (
                            <li key={n.name}>
                              <span className="font-semibold text-[#152C37]">{n.name}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-[#647C86]">No major nerves catalogued here.</p>
                      )}
                    </div>

                    <div className="rounded-xl bg-white border border-[#DCEEF3] p-2.5 space-y-1">
                      <div className="font-extrabold text-[#07585E]">Skin &amp; Organs</div>
                      <p className="text-[11px] text-[#4C6771] leading-snug">
                        <strong className="text-[#152C37]">Skin:</strong>{' '}
                        {regionSkinStructures.length > 0
                          ? regionSkinStructures.slice(0, 3).join(', ')
                          : 'Epidermis, dermis & subcutaneous tissue'}
                      </p>
                      {regionOrganStructures.length > 0 ? (
                        <p className="text-[11px] text-[#4C6771] leading-snug">
                          <strong className="text-[#152C37]">Organs:</strong>{' '}
                          {regionOrganStructures.slice(0, 3).join(', ')}
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#647C86]">No major internal organs in this surface region.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT SIDE: Body region name, symptoms, observable findings, plain-language explanation & guidance */}
              <div className="lg:col-span-6 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#F3FAFD] border border-[#DCEEF3] p-3">
                    <div className="text-[11px] font-semibold text-[#4C6771]">Body region</div>
                    <div className="text-sm font-extrabold text-[#152C37] mt-0.5">
                      {selectedRegion?.name || result.bodyRegion}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F3FAFD] border border-[#DCEEF3] p-3">
                    <div className="text-[11px] font-semibold text-[#4C6771]">Specific visible area</div>
                    <div className="text-sm font-extrabold text-[#152C37] mt-0.5">
                      {result.specificLocation || 'General region'}
                    </div>
                  </div>
                </div>

                {/* User-reported symptoms (editable and passed directly to Nearby Hospitals → My OP) */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="result-user-symptoms"
                    className="block text-xs font-extrabold text-[#152C37]"
                  >
                    {strings.scanUserSymptoms}
                  </label>
                  <textarea
                    id="result-user-symptoms"
                    rows={2}
                    value={reportedSymptoms}
                    onChange={(e) => setReportedSymptoms(e.target.value)}
                    placeholder="Describe pain, swelling, duration, or discomfort to share with a doctor…"
                    className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 py-2 text-xs sm:text-sm text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
                  />
                </div>

                {/* Observable External Findings */}
                <div className="space-y-1.5">
                  <h2 className="text-sm font-extrabold text-[#152C37]">{strings.scanObservableFindings}</h2>
                  {result.observableChanges.length > 0 ? (
                    <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-[#152C37]">
                      {result.observableChanges.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs sm:text-sm text-[#4C6771]">
                      {result.status === 'No obvious visible abnormality'
                        ? strings.scanNoObviousAbnormality
                        : 'No distinct external surface changes clearly identified from this photo.'}
                    </p>
                  )}
                </div>

                {/* Plain-language explanation */}
                <div className="space-y-1.5">
                  <h2 className="text-sm font-extrabold text-[#152C37]">{strings.scanSimpleExplanation}</h2>
                  <p className="text-xs sm:text-sm text-[#4C6771] leading-relaxed">
                    {result.summary}
                  </p>
                </div>

                {/* Explicit Non-Diagnostic Camera Limitation Notice */}
                <div className="rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/40 p-3.5 text-xs text-[#78350F] space-y-1">
                  <div className="font-extrabold flex items-center gap-1.5 text-[#92400E]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{strings.cannotAssessInternal}</span>
                  </div>
                  <p className="leading-relaxed">{strings.scanCannotDetectInternal}</p>
                </div>

                {/* Guidance to seek medical assessment */}
                <div className="rounded-xl bg-[#EAF6FB] border border-[#008B89]/25 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-[#07585E]">
                    <Stethoscope className="w-4 h-4 shrink-0" />
                    <span className="text-xs sm:text-sm font-extrabold">
                      {strings.scanCareGuidance}: {result.recommendedSpecialist}
                    </span>
                  </div>
                  {result.careGuidance.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-[#152C37]">
                      {result.careGuidance.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Essential Safety Check Questions */}
                {result.safetyQuestions.length > 0 && (
                  <div className="rounded-xl bg-[#F8FBFD] border border-[#D2E8EE] p-3.5 space-y-1.5">
                    <h2 className="text-xs font-extrabold text-[#07585E] uppercase tracking-wider">
                      Helpful questions for your doctor
                    </h2>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-[#152C37]">
                      {result.safetyQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-[11px] text-[#4C6771] italic pt-1 border-t border-[#EEF5F8]">
                  {result.uncertaintyNote}
                </p>

                {/* Consent toggle to carry scan summary reference into My OP draft */}
                <label className="flex items-start gap-2 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-2.5 text-[11px] text-[#152C37] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveRefConsent}
                    onChange={(e) => setSaveRefConsent(e.target.checked)}
                    className="mt-0.5 w-3.5 h-3.5 accent-[#008B89] shrink-0"
                  />
                  <span>
                    Include this region, reported symptoms, and scan summary reference when selecting a hospital for a <strong>My OP draft</strong> (no photo is attached).
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setVisitBriefOpen(true)}
                  className="w-full min-h-[42px] rounded-xl bg-white border border-[#008B89] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#EAF6FB] cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 text-[#008B89]" />
                  <span>Create Doctor Visit Brief from this finding</span>
                </button>
              </div>
            </div>
          </div>

          {/* BELOW THE SCAN RESULT: Prescribed Medicine Information (connected to Prescription Scanner) */}
          <PrescribedMedicineInfoSection
            strings={strings}
            onOpenPrescriptionScanner={onOpenPrescriptionScanner}
            onViewInPharmacy={onViewInPharmacy}
          />

          {/* BOTTOM ACTION BAR — Prominent "Find Nearby Hospitals" button carrying scan context */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="text-sm font-extrabold text-[#152C37]">
                Ready for an in-person doctor evaluation?
              </h3>
              <p className="text-xs text-[#4C6771]">
                Tap <strong>{strings.scanFindHospitals}</strong> to pick a verified hospital on the map and jump straight to a prefilled My OP draft.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleFindNearbyHospitals}
                className="min-h-[46px] px-5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs transition"
              >
                <MapPin className="w-4 h-4" />
                <span>{strings.scanFindHospitals}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {onCreateQuickOp && (
                <button
                  type="button"
                  onClick={() => onCreateQuickOp(saveRefConsent ? buildCurrentScanContext() : undefined)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Quick OP</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSkinCare}
                className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#F3FAFD] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#008B89]" />
                <span>Skin care guide</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* When user hasn't run a body scan yet, still let them access their uploaded prescribed medicines */}
      {!result && (
        <PrescribedMedicineInfoSection
          strings={strings}
          onOpenPrescriptionScanner={onOpenPrescriptionScanner}
          onViewInPharmacy={onViewInPharmacy}
        />
      )}

      {/* Live Camera Capture Modal */}
      {liveCameraOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Capture photo"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0B2542] border border-[#244E78] overflow-hidden shadow-2xl">
            <div className="px-4 py-3 flex items-center justify-between text-white border-b border-[#1E4570]">
              <span className="text-sm font-bold">Live Camera</span>
              <button
                type="button"
                onClick={stopLiveCamera}
                aria-label="Close camera"
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <video ref={videoRef} playsInline muted className="w-full aspect-[4/3] object-cover bg-black" />
            <div className="p-3.5 flex gap-2.5">
              <button
                type="button"
                onClick={captureFromVideo}
                className="flex-1 min-h-[44px] rounded-xl bg-[#008B89] hover:bg-[#00A5A2] text-white text-sm font-bold cursor-pointer"
              >
                Capture Photo
              </button>
              <button
                type="button"
                onClick={stopLiveCamera}
                className="min-h-[44px] px-4 rounded-xl bg-[#102E50] text-white text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
