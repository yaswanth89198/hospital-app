import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bone,
  Camera,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  FileWarning,
  HeartHandshake,
  ImageOff,
  Info,
  Loader2,
  MapPin,
  Maximize2,
  PhoneCall,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BODY_REGIONS, REGION_MAP } from '../anatomy';
import { resolveAnatomyAsset } from '../anatomy/assetManifest';
import { BodyFigureSvg } from '../components/BodyFigureSvg';
import { MedicinesReferenceHub } from '../components/medicines/MedicinesReferenceHub';
import { PatientVoiceBridge } from '../components/journey/PatientVoiceBridge';
import { RecoveryRoadmapPanel } from '../components/journey/RecoveryRoadmapPanel';
import { getBodyRegionDetailProfile } from '../data/bodyRegionDetails';
import {
  CARE_GUIDANCE_PROFILES,
  CARE_SYMPTOM_TAGS,
  classifyCareRegionGroup,
  detectUrgentSymptoms,
  MEDICINE_REFERENCES,
  QUICK_CARE_REGIONS,
  type MedicineReferenceItem,
  type SymptomTagId,
} from '../data/careGuideData';
import type { ViewSide } from '../anatomy/types';

interface CareGuideScreenProps {
  initialRegionId?: string;
  onExploreRegion: (regionId: string, layer?: 'bones' | 'muscles' | 'nerves' | 'skin' | 'organs' | 'vessels') => void;
  onOpenHospitals: () => void;
  onOpenSos: () => void;
  onCreateOp: () => void;
  onTriggerAlert: (params: {
    regionName: string;
    isUrgent: boolean;
    summary: string;
  }) => void;
  onAddCalendarEvent?: (ev: {
    title: string;
    date: string;
    time?: string;
    category: 'followup' | 'appointment' | 'report_date' | 'test_prep';
    notes?: string;
  }) => void;
}

interface VerifiedPhotoMatch {
  status: 'matched' | 'unavailable' | 'loading';
  imageUrl?: string | null;
  sourceUrl?: string | null;
  sourceLabel?: string | null;
  matchedTitle?: string | null;
  manufacturer?: string | null;
  reason?: string | null;
}

interface LightboxTarget {
  src: string;
  title: string;
  badge: string;
  caption?: string;
  sourceUrl?: string | null;
}

const PRESCRIPTION_BADGE_STYLES: Record<MedicineReferenceItem['prescriptionStatus'], string> = {
  OTC: 'bg-[#E6F6F5] text-[#07585E] border-[#008B89]/25',
  OTC_OR_RX: 'bg-amber-50 text-amber-800 border-amber-300',
  Rx: 'bg-red-50 text-red-800 border-red-200',
};

export const CareGuideScreen: React.FC<CareGuideScreenProps> = ({
  initialRegionId = 'knee_right',
  onExploreRegion,
  onOpenHospitals,
  onOpenSos,
  onCreateOp,
  onTriggerAlert,
  onAddCalendarEvent,
}) => {
  const safeInitial = REGION_MAP[initialRegionId] ? initialRegionId : 'knee_right';
  const [selectedRegionId, setSelectedRegionId] = useState<string>(safeInitial);
  const [bodySide, setBodySide] = useState<ViewSide>(
    safeInitial === 'back' || safeInitial === 'spine' ? 'back' : 'front'
  );
  const [bodyZoom, setBodyZoom] = useState<number>(1);
  const [selectedTags, setSelectedTags] = useState<SymptomTagId[]>(['pain_swelling']);
  const [customSymptoms, setCustomSymptoms] = useState<string>('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [showAllMedicines, setShowAllMedicines] = useState<boolean>(false);
  const [alertSavedMsg, setAlertSavedMsg] = useState<string | null>(null);
  const [careTab, setCareTab] = useState<'symptom' | 'medicines' | 'voice' | 'recovery'>('symptom');
  const [lightbox, setLightbox] = useState<LightboxTarget | null>(null);
  const [medPhotoMatches, setMedPhotoMatches] = useState<Record<string, VerifiedPhotoMatch>>({});
  const [brokenMedUrls, setBrokenMedUrls] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const selectedRegion = REGION_MAP[selectedRegionId] ?? REGION_MAP['knee_right'];
  const regionGroup = useMemo(() => classifyCareRegionGroup(selectedRegionId), [selectedRegionId]);
  const profile = CARE_GUIDANCE_PROFILES[regionGroup];
  const detailProfile = useMemo(
    () => getBodyRegionDetailProfile(selectedRegionId),
    [selectedRegionId]
  );

  // Context-specific urgent detection triggered ONLY by symptoms the user actually enters
  const detectedUrgentSignals = useMemo(
    () => detectUrgentSymptoms(customSymptoms),
    [customSymptoms]
  );
  const hasUrgentSignal = detectedUrgentSignals.length > 0;

  // STRICT EXACT REGION MATCH — never substitutes an unrelated body part image
  const activeIllustration = useMemo(() => {
    const resolved = resolveAnatomyAsset({
      regionId: selectedRegionId,
      layer: profile.preferredLayer,
      orientation: bodySide,
    });
    if (resolved.asset && resolved.isExactMatch) {
      return {
        src: resolved.asset.src,
        title: `${selectedRegion.name} — ${resolved.asset.title}`,
        caption: resolved.asset.alt,
        source: resolved.asset.source,
      };
    }
    return {
      src: '',
      title: `No region-specific plate available for ${selectedRegion.name}`,
      caption:
        'Educational reference illustration unavailable for this exact region. AnatoScan AI never substitutes an unrelated body part image.',
      source: '',
    };
  }, [selectedRegionId, selectedRegion.name, profile.preferredLayer, bodySide]);

  const displayedMedicines = useMemo(() => {
    if (showAllMedicines || selectedTags.length === 0) return MEDICINE_REFERENCES;
    const matches = MEDICINE_REFERENCES.filter((m) =>
      m.relevantTags.some((t) => selectedTags.includes(t))
    );
    return matches.length > 0 ? matches : MEDICINE_REFERENCES.slice(0, 4);
  }, [showAllMedicines, selectedTags]);

  // Fetch verified real-world product photos strictly via /api/medicines/match
  // Never reuses generic tablet/ointment placeholders and never assigns brands when only generic is known.
  useEffect(() => {
    let cancelled = false;
    const missing = displayedMedicines.filter((m) => !medPhotoMatches[m.id]);
    if (missing.length === 0) return;

    setMedPhotoMatches((prev) => {
      const next = { ...prev };
      for (const m of missing) {
        if (!next[m.id]) next[m.id] = { status: 'loading' };
      }
      return next;
    });

    for (const med of missing) {
      const params = new URLSearchParams({
        generic: med.genericMatchName,
        dosageForm: med.dosageFormMatch,
      });
      if (med.strengthHint) params.set('strength', med.strengthHint);

      fetch(`/api/medicines/match?${params.toString()}`)
        .then(async (res) => {
          if (!res.ok) throw new Error('match failed');
          return (await res.json()) as {
            status?: string;
            primaryImageUrl?: string | null;
            imageUrl?: string | null;
            sourceUrl?: string | null;
            source?: string | null;
            sourceName?: string | null;
            title?: string | null;
            brandName?: string | null;
            manufacturer?: string | null;
            reason?: string | null;
          };
        })
        .then((data) => {
          if (cancelled) return;
          const imgUrl = data.imageUrl || data.primaryImageUrl || null;
          if (
            (data.status === 'verified_brand' ||
              data.status === 'verified_generic' ||
              data.status === 'matched') &&
            imgUrl
          ) {
            setMedPhotoMatches((prev) => ({
              ...prev,
              [med.id]: {
                status: 'matched',
                imageUrl: imgUrl,
                sourceUrl: data.sourceUrl || med.sourceUrl,
                sourceLabel: data.sourceName || data.source || 'NIH DailyMed (U.S. NLM)',
                matchedTitle: data.title || data.brandName || med.genericName,
                manufacturer: data.manufacturer || null,
              },
            }));
          } else {
            setMedPhotoMatches((prev) => ({
              ...prev,
              [med.id]: {
                status: 'unavailable',
                reason: data.reason || 'Exact product photo unavailable',
              },
            }));
          }
        })
        .catch(() => {
          if (cancelled) return;
          setMedPhotoMatches((prev) => ({
            ...prev,
            [med.id]: {
              status: 'unavailable',
              reason: 'Exact product photo unavailable',
            },
          }));
        });
    }

    return () => {
      cancelled = true;
    };
  }, [displayedMedicines, medPhotoMatches]);

  const reportedTagLabels = useMemo(
    () => CARE_SYMPTOM_TAGS.filter((t) => selectedTags.includes(t.id)).map((t) => t.label),
    [selectedTags]
  );

  const toggleTag = (tagId: SymptomTagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleSelectRegion = (regionId: string) => {
    setSelectedRegionId(regionId);
    if (regionId === 'back' || regionId === 'spine') {
      setBodySide('back');
    } else {
      setBodySide('front');
    }
  };

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCheckAndNotify = () => {
    const summaryParts = [
      reportedTagLabels.length > 0 ? reportedTagLabels.join(', ') : 'No symptom tags selected',
      customSymptoms.trim() ? `“${customSymptoms.trim().slice(0, 90)}”` : '',
    ].filter(Boolean);
    const summary = summaryParts.join(' — ');

    onTriggerAlert({
      regionName: selectedRegion.name,
      isUrgent: hasUrgentSignal,
      summary,
    });

    setAlertSavedMsg(
      hasUrgentSignal
        ? 'Urgent symptoms detected and saved to Notifications. Call 112 (India) or visit the nearest emergency department immediately.'
        : 'Care guidance summary updated and saved to your Notifications bell.'
    );
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-5">
      {/* Page Title & Safety Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#008B89]">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Clinician-Reviewed Reference</span>
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37] mt-0.5">
            Care Guide &amp; Medicine Info
          </h1>
          <p className="text-xs sm:text-sm text-[#4C6771] mt-0.5 max-w-2xl">
            Select an area, report symptoms, and review complete region anatomy, educational guidance, and verified medicine references side by side.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenHospitals}
          className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#008B89]/35 text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer whitespace-nowrap"
        >
          <MapPin className="w-4 h-4 text-[#008B89]" />
          <span>Nearby Hospitals</span>
        </button>
      </div>

      {/* Segmented Switcher: Symptom Care Guide, Medicines & Devices, Voice Bridge, Recovery Roadmap */}
      <div
        className="flex gap-1.5 overflow-x-auto pb-1 rounded-2xl bg-white border border-[#D2E8EE] p-1.5 shadow-2xs"
        role="tablist"
        aria-label="Care Guide sections"
      >
        {(
          [
            { id: 'symptom', label: 'Symptom Care Guide' },
            { id: 'medicines', label: 'Medicines & Devices' },
            { id: 'voice', label: 'Voice Bridge' },
            { id: 'recovery', label: 'Recovery Roadmap' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={careTab === t.id}
            onClick={() => setCareTab(t.id)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              careTab === t.id
                ? 'bg-[#008B89] text-white'
                : 'text-[#4C6771] hover:bg-[#F3FAFD]'
            }`}
          >
            {t.id === 'symptom' && <Stethoscope className="w-4 h-4" />}
            {t.id === 'medicines' && <Pill className="w-4 h-4" />}
            {t.id === 'voice' && <HeartHandshake className="w-4 h-4" />}
            {t.id === 'recovery' && <ClipboardList className="w-4 h-4" />}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {careTab === 'medicines' ? (
        <MedicinesReferenceHub />
      ) : careTab === 'voice' ? (
        <PatientVoiceBridge
          initialRegionId={selectedRegionId}
          onExploreRegion={(regionId) => onExploreRegion(regionId)}
        />
      ) : careTab === 'recovery' ? (
        <RecoveryRoadmapPanel onAddCalendarEvent={onAddCalendarEvent} />
      ) : (
        <>
          {/* Non-diagnostic / non-prescribing notice */}
          <div className="rounded-xl bg-[#EAF6FB] border border-[#008B89]/25 px-3.5 py-2.5 text-xs text-[#152C37] flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              <strong>Educational guide only:</strong> Selecting a body part is not a diagnosis. AnatoScan AI cannot diagnose fractures or tissue injury from ordinary photos and never automatically prescribes medicines.
            </span>
          </div>

          {/* Top Two-Column Interactive Workspace: Inputs + Highlighted Anatomy Model */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Symptom, Region & Optional Photo Input Card */}
            <section className="lg:col-span-7 rounded-2xl bg-white border border-[#D2E8EE] p-4 sm:p-5 space-y-4 shadow-2xs">
              <div>
                <label
                  htmlFor="care-region-select"
                  className="block text-xs font-extrabold uppercase tracking-wider text-[#07585E] mb-2"
                >
                  1. Body region
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {QUICK_CARE_REGIONS.map((q) => {
                    const active = selectedRegionId === q.regionId;
                    return (
                      <button
                        key={q.regionId}
                        type="button"
                        onClick={() => handleSelectRegion(q.regionId)}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                          active
                            ? 'bg-[#008B89] text-white border-[#008B89]'
                            : 'bg-[#F3FAFD] text-[#152C37] border-[#D2E8EE] hover:bg-[#DFF3F2]'
                        }`}
                      >
                        {q.label}
                      </button>
                    );
                  })}
                </div>
                <select
                  id="care-region-select"
                  value={selectedRegionId}
                  onChange={(e) => handleSelectRegion(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm font-semibold text-[#152C37]"
                >
                  {BODY_REGIONS.map((reg) => (
                    <option key={reg.id} value={reg.id}>
                      {reg.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#07585E] mb-2">
                  2. Reported symptoms
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CARE_SYMPTOM_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTag(tag.id)}
                        aria-pressed={active}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                          active
                            ? 'bg-[#07585E] text-white border-[#07585E]'
                            : 'bg-white text-[#4C6771] border-[#D2E8EE] hover:bg-[#EAF6FB] hover:text-[#152C37]'
                        }`}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  value={customSymptoms}
                  onChange={(e) => setCustomSymptoms(e.target.value)}
                  rows={3}
                  placeholder="Optional: describe how it started, duration, what triggers discomfort, or any concerning symptoms…"
                  className="mt-2.5 w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 py-2.5 text-sm text-[#152C37] placeholder:text-[#78929C] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
                />
              </div>

              {/* Optional Injury Photo (Camera + Gallery) */}
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#07585E] mb-1.5">
                  3. Optional external photo (stored locally only)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
                {photoDataUrl ? (
                  <div className="flex items-center gap-3 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({
                          src: photoDataUrl,
                          title: 'Uploaded External Photo',
                          badge: 'Patient-supplied photo (not a scan)',
                          caption: 'Stored locally in your browser session only. Ordinary photos cannot confirm fractures, ligament tears, or internal injury.',
                        })
                      }
                      className="shrink-0 rounded-lg overflow-hidden border border-[#D2E8EE] hover:border-[#008B89] cursor-pointer"
                      aria-label="Enlarge uploaded photo"
                    >
                      <img
                        src={photoDataUrl}
                        alt="Uploaded external concern reference"
                        className="w-20 h-16 object-cover"
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#152C37]">Photo attached for personal notes</p>
                      <p className="text-[11px] text-[#4C6771] mt-0.5 leading-snug">
                        Tap thumbnail to enlarge. Ordinary photos cannot reveal fractures, internal swelling, or tissue tears.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoDataUrl(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                        if (cameraInputRef.current) cameraInputRef.current.value = '';
                      }}
                      aria-label="Remove attached photo"
                      className="min-w-[40px] min-h-[40px] rounded-lg bg-white border border-[#D2E8EE] text-[#4C6771] hover:text-red-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[44px] rounded-xl border border-dashed border-[#008B89]/45 bg-[#F3FAFD] hover:bg-[#DFF3F2] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Take photo (Camera)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[44px] rounded-xl border border-dashed border-[#008B89]/45 bg-[#F3FAFD] hover:bg-[#DFF3F2] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Upload from gallery</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleCheckAndNotify}
                className={`w-full min-h-[46px] rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-colors ${
                  hasUrgentSignal
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#008B89] hover:bg-[#07585E]'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span>
                  {hasUrgentSignal
                    ? 'Review urgent guidance & emergency steps'
                    : 'Save & view body region information'}
                </span>
              </button>

              {alertSavedMsg && (
                <div
                  role={hasUrgentSignal ? 'alert' : 'status'}
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2 ${
                    hasUrgentSignal
                      ? 'bg-red-50 text-red-800 border border-red-200'
                      : 'bg-[#E6F6F5] text-[#07585E] border border-[#008B89]/25'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{alertSavedMsg}</span>
                </div>
              )}
            </section>

            {/* Right: Highlighted Realistic Full-Body Anatomy View */}
            <section className="lg:col-span-5 rounded-2xl bg-[#0B2542] border border-[#193B62] p-3.5 flex flex-col justify-between text-white shadow-sm">
              <div className="flex items-center justify-between gap-2 pb-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4]">
                    Highlighted Region
                  </p>
                  <h2 className="text-base font-extrabold text-white leading-tight">
                    {selectedRegion.name}
                  </h2>
                </div>

                <div className="flex items-center gap-1">
                  {(['front', 'back'] as ViewSide[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setBodySide(s)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer ${
                        bodySide === s
                          ? 'bg-[#008B89] text-white'
                          : 'bg-white/10 text-white/80 hover:bg-white/20'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative rounded-xl overflow-hidden bg-[#0B2542] min-h-[360px] flex items-center justify-center">
                <BodyFigureSvg
                  side={bodySide}
                  layer={profile.preferredLayer}
                  selectedContourId={selectedRegionId}
                  zoom={bodyZoom}
                  compact
                  onSelectContour={(c) => handleSelectRegion(c.bodyRegionId)}
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10 mt-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBodyZoom((z) => Math.max(1, Number((z - 0.3).toFixed(1))))}
                    aria-label="Zoom out anatomy view"
                    className="min-w-[36px] min-h-[36px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setBodyZoom((z) => Math.min(2.2, Number((z + 0.3).toFixed(1))))}
                    aria-label="Zoom in anatomy view"
                    className="min-w-[36px] min-h-[36px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onExploreRegion(selectedRegionId, profile.preferredLayer)}
                  className="min-h-[36px] px-3 rounded-lg bg-[#008B89] hover:bg-[#0D9488] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open in Anatomy Explorer</span>
                </button>
              </div>
            </section>
          </div>

          {/* Context-Specific Urgent Banner — ONLY displayed when relevant warning symptoms are actually entered */}
          {hasUrgentSignal && (
            <section
              role="alert"
              className="rounded-2xl bg-[#991B1B] text-white p-5 shadow-md space-y-3"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-7 h-7 text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold leading-tight">
                    Urgent Symptom Alert — Seek Immediate Care
                  </h2>
                  <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                    Your entered description mentions potential emergency warning symptom{detectedUrgentSignals.length > 1 ? 's' : ''}. Do not wait for home care or rely on this app.
                  </p>
                  <ul className="list-disc pl-5 text-xs text-amber-100 space-y-0.5 pt-1">
                    {detectedUrgentSignals.map((sig) => (
                      <li key={sig.id}>
                        <strong>{sig.label}</strong> — {sig.urgentNote}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href="tel:112"
                  className="min-h-[44px] px-5 rounded-xl bg-white text-[#991B1B] font-extrabold text-sm inline-flex items-center gap-2 hover:bg-amber-50"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Call 112 (Emergency)</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenSos}
                  className="min-h-[44px] px-4 rounded-xl bg-white/15 border border-white/30 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 hover:bg-white/25 cursor-pointer"
                >
                  <span>Open Emergency SOS</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenHospitals}
                  className="min-h-[44px] px-4 rounded-xl bg-white/15 border border-white/30 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 hover:bg-white/25 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Nearest Hospitals</span>
                </button>
              </div>
            </section>
          )}

          {/* Side-by-Side 10-Section Body Region Information + Realistic Anatomy Illustration */}
          <div ref={resultsRef} className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#008B89]">
                  Structured Body Region Overview
                </p>
                <h2 className="text-xl font-extrabold text-[#152C37] mt-0.5">
                  {selectedRegion.name} — Complete Information
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                <span className="rounded-md bg-[#EAF6FB] border border-[#D2E8EE] text-[#07585E] px-2 py-0.5">
                  Educational reference
                </span>
                <span className="rounded-md bg-[#F0FDF4] border border-emerald-200 text-emerald-800 px-2 py-0.5">
                  Patient-reported
                </span>
                <span className="rounded-md bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5">
                  Confirmed findings
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT SIDE: Complete 10-Section Patient-Friendly Details */}
              <div className="lg:col-span-7 space-y-3">
                {/* 1. Selected body part */}
                <SectionCard number="1" title="Selected Body Part" badge="Educational reference" badgeTone="edu">
                  <p className="text-sm font-extrabold text-[#152C37]">{selectedRegion.name}</p>
                  <p className="text-xs text-[#4C6771] leading-relaxed mt-1">
                    {selectedRegion.summary}
                  </p>
                </SectionCard>

                {/* 2. User-reported symptoms */}
                <SectionCard number="2" title="User-Reported Symptoms" badge="Patient-reported" badgeTone="reported">
                  {reportedTagLabels.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {reportedTagLabels.map((lbl) => (
                        <span
                          key={lbl}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-900"
                        >
                          {lbl}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#4C6771]">No symptom tags selected yet.</p>
                  )}
                  {customSymptoms.trim() ? (
                    <p className="text-xs text-[#152C37] bg-[#F8FCFE] border border-[#D2E8EE] rounded-lg px-3 py-2 mt-2 leading-relaxed">
                      <strong>Your note:</strong> {customSymptoms.trim()}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#647C86] mt-1.5">
                      No additional written description provided.
                    </p>
                  )}
                </SectionCard>

                {/* 3. Visible observations */}
                <SectionCard number="3" title="Visible Observations" badge="Patient-reported" badgeTone="reported">
                  {photoDataUrl ? (
                    <div className="flex items-start gap-3">
                      <img
                        src={photoDataUrl}
                        alt="Patient-supplied photo"
                        className="w-16 h-16 rounded-lg object-cover border border-[#D2E8EE] shrink-0"
                      />
                      <p className="text-xs text-[#4C6771] leading-relaxed">
                        External photo attached for your own notes during a doctor visit. AnatoScan AI does <strong>not</strong> perform automated fracture, tear, or disease diagnosis from ordinary photos.
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-[#4C6771] leading-relaxed">
                      No external photograph or clinical inspection observation is attached. Visible skin changes, swelling, bruising, or deformity should be documented in person by a clinician.
                    </p>
                  )}
                </SectionCard>

                {/* 4. Relevant bones and their functions */}
                <SectionCard number="4" title="Relevant Bones &amp; Their Functions" badge="Educational reference" badgeTone="edu" icon={<Bone className="w-3.5 h-3.5 text-[#008B89]" />}>
                  {detailProfile.bonesAndFunctions.length > 0 ? (
                    <ul className="space-y-2">
                      {detailProfile.bonesAndFunctions.map((b) => (
                        <li key={b.name} className="rounded-lg bg-[#F3FAFD] border border-[#E2EFF4] px-3 py-2 text-xs">
                          <span className="font-extrabold text-[#152C37]">{b.name}:</span>{' '}
                          <span className="text-[#4C6771] leading-relaxed">{b.role}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#647C86]">Soft-tissue dominant region — explore the Skeletal layer in Anatomy Explorer for nearby bones.</p>
                  )}
                </SectionCard>

                {/* 5. Relevant muscles, ligaments & soft tissues */}
                <SectionCard number="5" title="Relevant Muscles, Ligaments &amp; Soft Tissues" badge="Educational reference" badgeTone="edu">
                  {detailProfile.musclesAndSoftTissues.length > 0 ? (
                    <ul className="space-y-2">
                      {detailProfile.musclesAndSoftTissues.map((m) => (
                        <li key={m.name} className="rounded-lg bg-[#FDF8F8] border border-red-100 px-3 py-2 text-xs">
                          <span className="font-extrabold text-[#7F1D1D]">{m.name}:</span>{' '}
                          <span className="text-[#4C6771] leading-relaxed">{m.role}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#647C86]">Explore the Muscles layer in Anatomy Explorer to inspect surrounding tissues.</p>
                  )}
                </SectionCard>

                {/* 6. Relevant nerves */}
                <SectionCard number="6" title="Relevant Nerves" badge="Educational reference" badgeTone="edu">
                  {detailProfile.nerves.length > 0 ? (
                    <ul className="space-y-2">
                      {detailProfile.nerves.map((n) => (
                        <li key={n.name} className="rounded-lg bg-amber-50/70 border border-amber-200/80 px-3 py-2 text-xs">
                          <span className="font-extrabold text-amber-950">{n.name}:</span>{' '}
                          <span className="text-amber-900/85 leading-relaxed">{n.role}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#647C86]">Explore the Nerves layer in Anatomy Explorer for nearby neural pathways.</p>
                  )}
                </SectionCard>

                {/* 7. General possible causes */}
                <SectionCard number="7" title="General Possible Causes (When Relevant)" badge="Educational reference" badgeTone="edu">
                  <p className="text-[11px] text-[#647C86] mb-1.5">
                    General educational categories only — not a personal diagnosis.
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#152C37] leading-relaxed">
                    {detailProfile.generalPossibleCauses.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </SectionCard>

                {/* 8. Confirmed findings from uploaded medical reports */}
                <SectionCard number="8" title="Confirmed Findings from Uploaded Medical Reports" badge="Confirmed findings" badgeTone="confirmed">
                  <div className="rounded-lg bg-amber-50/70 border border-amber-200 px-3 py-2.5 flex items-start gap-2 text-xs text-amber-950">
                    <FileWarning className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">No uploaded medical report linked</p>
                      <p className="text-[11px] text-amber-900/85 mt-0.5 leading-relaxed">
                        AnatoScan AI never invents lab values, imaging findings, or clinical diagnoses. Upload an official X-ray, MRI, or lab report in <strong>Report Scan</strong> to review verified extracted text.
                      </p>
                    </div>
                  </div>
                </SectionCard>

                {/* 9. What cannot be confirmed from available data */}
                <SectionCard number="9" title="What Cannot Be Confirmed From Available Data" badge="Safety boundary" badgeTone="edu">
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#4C6771] leading-relaxed">
                    {detailProfile.cannotConfirmList.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </SectionCard>

                {/* 10. Appropriate next steps & clinician review */}
                <SectionCard number="10" title="Appropriate Next Steps &amp; Clinician Review" badge="Care guidance" badgeTone="edu" icon={<HeartHandshake className="w-3.5 h-3.5 text-[#008B89]" />}>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#152C37] leading-relaxed mb-3">
                    {profile.generalCareSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>

                  <div className="rounded-xl bg-[#07585E] text-white p-3.5 space-y-2.5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#5EEAD4]">
                        Recommended Clinical Assessment
                      </p>
                      <p className="text-sm font-extrabold mt-0.5">{profile.specialist}</p>
                      <p className="text-[11px] text-white/85">
                        Alternate specialty when relevant: {profile.secondarySpecialist}.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={onOpenHospitals}
                        className="min-h-[38px] px-3.5 rounded-xl bg-white text-[#07585E] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#EAF6FB] cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Nearby Hospitals</span>
                      </button>
                      <button
                        type="button"
                        onClick={onCreateOp}
                        className="min-h-[38px] px-3.5 rounded-xl bg-[#008B89] border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#0D9488] cursor-pointer"
                      >
                        <span>Prepare OP Card</span>
                      </button>
                      <a
                        href="tel:112"
                        className="min-h-[38px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>112</span>
                      </a>
                    </div>
                  </div>
                </SectionCard>
              </div>

              {/* RIGHT SIDE: Matching Realistic Medical Atlas Illustration (Sticky on Desktop) */}
              <aside className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl overflow-hidden bg-[#081B2C] border border-[#193B62] text-white shadow-sm">
                <div className="px-4 py-2.5 bg-[#0D2740] border-b border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5EEAD4]">
                    Educational reference – not a patient scan
                  </span>
                  {activeIllustration.src && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({
                          src: activeIllustration.src,
                          title: activeIllustration.title,
                          badge: 'Educational reference – not a patient scan',
                          caption: activeIllustration.caption,
                        })
                      }
                      className="min-h-[28px] px-2 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      aria-label="Enlarge anatomy illustration"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>Enlarge</span>
                    </button>
                  )}
                </div>

                {activeIllustration.src ? (
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({
                        src: activeIllustration.src,
                        title: activeIllustration.title,
                        badge: 'Educational reference – not a patient scan',
                        caption: activeIllustration.caption,
                      })
                    }
                    className="block w-full bg-[#081B2C] aspect-[4/3] overflow-hidden cursor-zoom-in"
                  >
                    <img
                      key={`${selectedRegionId}-${activeIllustration.src}`}
                      src={activeIllustration.src}
                      alt={activeIllustration.title}
                      className="w-full h-full object-contain bg-[#081B2C]"
                    />
                  </button>
                ) : (
                  <div className="aspect-[4/3] bg-[#081B2C] flex flex-col items-center justify-center p-6 text-center text-[#9CC7D8] gap-2">
                    <ImageOff className="w-8 h-8 opacity-75" />
                    <p className="text-xs font-bold">Educational reference image unavailable</p>
                    <p className="text-[11px] text-[#9CC7D8]/80 max-w-xs">
                      No exact verified illustration is bundled for this body part. We never show an unrelated region image.
                    </p>
                  </div>
                )}

                <div className="p-4 space-y-1.5 border-t border-white/10">
                  <h3 className="text-sm sm:text-base font-extrabold leading-snug">
                    {activeIllustration.title}
                  </h3>
                  <p className="text-xs text-white/80 leading-relaxed">
                    {activeIllustration.caption}
                  </p>
                  <p className="text-[10px] font-semibold text-[#9CC7D8] pt-1">
                    Normal educational anatomy only · Does not display patient injuries, fractures, or scan results.
                  </p>
                </div>
              </aside>
            </div>
          </div>

          {/* Verified Generic Medicine Information Section — HORIZONTAL ROWS (Left Info | Right Small Verified Photo) */}
          <section className="space-y-3 pt-2">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#008B89]">
                  <Pill className="w-3.5 h-3.5" />
                  <span>Verified Generic Medicine Reference</span>
                </div>
                <h2 className="text-xl font-extrabold text-[#152C37] mt-0.5">
                  Medicine Information (Educational Only)
                </h2>
                <p className="text-xs text-[#4C6771] mt-0.5">
                  Generic ingredients only — no brand names are auto-assigned. Real product photos load only when matched to verified registry packaging.
                </p>
              </div>

              <div className="inline-flex rounded-xl bg-white border border-[#D2E8EE] p-1">
                <button
                  type="button"
                  onClick={() => setShowAllMedicines(false)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                    !showAllMedicines ? 'bg-[#008B89] text-white' : 'text-[#4C6771] hover:text-[#152C37]'
                  }`}
                >
                  Relevant
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllMedicines(true)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                    showAllMedicines ? 'bg-[#008B89] text-white' : 'text-[#4C6771] hover:text-[#152C37]'
                  }`}
                >
                  All ({MEDICINE_REFERENCES.length})
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {displayedMedicines.map((med) => {
                const match = medPhotoMatches[med.id];
                const url = match?.status === 'matched' ? match.imageUrl || null : null;
                const showPhoto = Boolean(url && !brokenMedUrls[url]);

                return (
                  <article
                    key={med.id}
                    className="rounded-2xl bg-white border border-[#D2E8EE] p-4 shadow-2xs flex flex-col sm:flex-row items-stretch justify-between gap-4"
                  >
                    {/* Left: Complete Medicine Information */}
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#008B89]">
                          {med.classLabel}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${
                            PRESCRIPTION_BADGE_STYLES[med.prescriptionStatus]
                          }`}
                        >
                          {med.prescriptionLabel}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-[#152C37] leading-snug">
                        {med.genericName}
                      </h3>

                      <p className="text-xs text-[#152C37] leading-relaxed">
                        <strong>Educational uses:</strong> {med.uses}
                      </p>

                      <div className="text-xs text-[#4C6771] space-y-1">
                        <p>
                          <strong className="text-[#152C37]">Common side effects:</strong>{' '}
                          {med.sideEffects.join('; ')}.
                        </p>
                        <p>
                          <strong className="text-[#152C37]">Contraindications / precautions:</strong>{' '}
                          {med.contraindications.join('; ')}.
                        </p>
                      </div>

                      <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] text-amber-900 flex items-start gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>Allergy warning:</strong> {med.allergyWarnings}
                        </span>
                      </div>

                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#647C86] font-semibold">
                          Generic reference only · Ask doctor/pharmacist
                        </span>
                        <a
                          href={med.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#008B89] hover:text-[#07585E] hover:underline whitespace-nowrap"
                        >
                          <span>{med.sourceLabel}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    {/* Right: Small Verified Product Photo (Tap to Enlarge) */}
                    <div className="w-full sm:w-36 shrink-0 flex flex-col justify-center">
                      {match?.status === 'loading' ? (
                        <div className="w-full h-28 rounded-xl border border-[#D2E8EE] bg-[#F3FAFD] flex flex-col items-center justify-center gap-1.5 text-[#4C6771]">
                          <Loader2 className="w-4 h-4 animate-spin text-[#008B89]" />
                          <span className="text-[10px] font-semibold">Checking registry…</span>
                        </div>
                      ) : showPhoto && url ? (
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({
                              src: url,
                              title: match?.matchedTitle || med.genericName,
                              badge: `Verified registry photo · ${match?.sourceLabel || 'NIH DailyMed'}`,
                              caption: match?.manufacturer
                                ? `Matched generic active ingredient (${med.genericName}) — Manufacturer: ${match.manufacturer}. Verify exact brand/strength with your pharmacist.`
                                : `Matched generic active ingredient (${med.genericName}). Always verify strength and packaging with your pharmacist.`,
                              sourceUrl: match?.sourceUrl || med.sourceUrl,
                            })
                          }
                          className="group w-full h-28 rounded-xl border border-[#D2E8EE] hover:border-[#008B89] bg-white p-1.5 flex flex-col items-center justify-center cursor-zoom-in transition-colors"
                          aria-label={`Enlarge ${med.genericName} product photo`}
                        >
                          <img
                            src={url}
                            alt={`${match?.matchedTitle || med.genericName} packaging reference`}
                            loading="lazy"
                            onError={() => setBrokenMedUrls((prev) => ({ ...prev, [url]: true }))}
                            className="max-h-20 max-w-full object-contain"
                          />
                          <span className="text-[10px] font-bold text-[#008B89] mt-1 inline-flex items-center gap-1">
                            <Maximize2 className="w-2.5 h-2.5" />
                            <span>Tap to enlarge</span>
                          </span>
                        </button>
                      ) : (
                        <div className="w-full h-28 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 flex flex-col items-center justify-center text-center gap-1 text-[#647C86]">
                          <ImageOff className="w-5 h-5 text-[#94A3B8]" />
                          <span className="text-[10px] font-bold text-[#475569] leading-tight">
                            Exact product photo unavailable
                          </span>
                          <span className="text-[9px] text-[#647C86] leading-tight">
                            No generic placeholder shown
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Government Health Schemes, Cost Estimates & Insurance Guidance */}
          <section className="rounded-2xl bg-white border border-[#D2E8EE] p-4 sm:p-5 space-y-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#008B89]">
                Official Public Health Support (India)
              </p>
              <h2 className="text-lg font-extrabold text-[#152C37] mt-0.5">
                Government Health Schemes &amp; Hospital Cost Guidance
              </h2>
              <p className="text-xs text-[#4C6771] mt-0.5">
                Verify eligibility, participating hospitals, and package estimates strictly through official government portals. AnatoScan AI cannot confirm eligibility or insurance approval.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {[
                {
                  title: 'Ayushman Bharat PM-JAY',
                  desc: 'Official portal to check eligibility and empaneled hospitals.',
                  url: 'https://pmjay.gov.in/',
                },
                {
                  title: 'ABDM / ABHA',
                  desc: 'Optional national digital health ID and consent-based records.',
                  url: 'https://abdm.gov.in/',
                },
                {
                  title: 'ORS Hospital Portal',
                  desc: 'Official online OP registration system for participating govt hospitals.',
                  url: 'https://ors.gov.in/',
                },
                {
                  title: 'NHA Facility Registry',
                  desc: 'Verify registered clinics and hospitals across India.',
                  url: 'https://facility.abdm.gov.in/',
                },
              ].map((scheme) => (
                <a
                  key={scheme.url}
                  href={scheme.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] hover:border-[#008B89] p-3 flex flex-col justify-between gap-2 transition"
                >
                  <div>
                    <h3 className="font-extrabold text-[#152C37]">{scheme.title}</h3>
                    <p className="text-[11px] text-[#4C6771] mt-1 leading-relaxed">{scheme.desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#008B89]">
                    Official site <ExternalLink className="w-3 h-3" />
                  </span>
                </a>
              ))}
            </div>

            <p className="text-[11px] text-[#4C6771] bg-[#FFFBEB] border border-amber-200 rounded-xl px-3 py-2">
              <strong>Cost &amp; insurance note:</strong> Always request written treatment estimates, room-rent limits, and pre-authorization status directly from the hospital billing desk or your insurer.
            </p>
          </section>
        </>
      )}

      {/* Tap-to-Enlarge Lightbox Modal (for Anatomy Plates, Medicine Packaging & Uploaded Photo) */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onClick={() => setLightbox(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-white border border-[#D2E8EE] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#F3FAFD] border-b border-[#D2E8EE] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#008B89]">
                  {lightbox.badge}
                </p>
                <h3 className="text-sm sm:text-base font-extrabold text-[#152C37] truncate mt-0.5">
                  {lightbox.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close enlarged view"
                className="min-w-[36px] min-h-[36px] rounded-lg bg-white border border-[#D2E8EE] text-[#152C37] hover:bg-red-50 hover:text-red-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#081B2C] flex items-center justify-center p-3 overflow-auto flex-1 min-h-[260px]">
              <img
                src={lightbox.src}
                alt={lightbox.title}
                className="max-h-[62vh] max-w-full object-contain rounded-lg bg-white/5"
              />
            </div>
            {(lightbox.caption || lightbox.sourceUrl) && (
              <div className="px-4 py-3 bg-white border-t border-[#D2E8EE] flex flex-wrap items-center justify-between gap-3">
                {lightbox.caption && (
                  <p className="text-xs text-[#4C6771] leading-relaxed flex-1 min-w-[200px]">
                    {lightbox.caption}
                  </p>
                )}
                {lightbox.sourceUrl && (
                  <a
                    href={lightbox.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#008B89] hover:text-[#07585E] hover:underline shrink-0"
                  >
                    <span>Open Source</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const SectionCard: React.FC<{
  number: string;
  title: string;
  badge: string;
  badgeTone: 'edu' | 'reported' | 'confirmed';
  icon?: React.ReactNode;
  children: React.ReactNode;
}> = ({ number, title, badge, badgeTone, icon, children }) => {
  const toneClass =
    badgeTone === 'reported'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : badgeTone === 'confirmed'
      ? 'bg-amber-50 border-amber-200 text-amber-800'
      : 'bg-[#EAF6FB] border-[#D2E8EE] text-[#07585E]';

  return (
    <section className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-[#152C37] flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#008B89] text-white text-xs font-extrabold shrink-0">
            {number}
          </span>
          {icon}
          <span>{title}</span>
        </h3>
        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${toneClass}`}>
          {badge}
        </span>
      </div>
      <div>{children}</div>
    </section>
  );
};
