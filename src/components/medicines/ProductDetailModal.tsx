import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  ImageOff,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MED_UI_STRINGS,
  type CuratedMedicineProduct,
  type MedicalDeviceItem,
  type MedicalLang,
} from '../../data/medicalCatalogData';

interface LiveDetailImage {
  name: string;
  label: string;
  url: string;
}

interface LiveMedicineDetail {
  setid: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  drugClass: string;
  productType: string;
  routes: string;
  substanceNames: string;
  strengthOrPackaging: string;
  indications: string;
  sideEffects: string;
  contraindications: string;
  warningsAndAllergies: string;
  drugInteractions: string;
  storage: string;
  dosageNote: string;
  images: LiveDetailImage[];
  sourceName: string;
  sourceUrl: string;
  lastUpdated: string;
  fetchedAt: string;
}

export type DetailModalTarget =
  | { kind: 'spl'; setid: string; curated?: CuratedMedicineProduct; fallbackTitle?: string; fallbackManufacturer?: string }
  | { kind: 'device'; device: MedicalDeviceItem };

interface ProductDetailModalProps {
  target: DetailModalTarget | null;
  lang: MedicalLang;
  onClose: () => void;
}

function showVal(v: string | undefined | null, fallback: string): string {
  const s = (v || '').trim();
  return s && s.toLowerCase() !== 'information unavailable' ? s : fallback;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  target,
  lang,
  onClose,
}) => {
  const t = MED_UI_STRINGS[lang];
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<LiveMedicineDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  useEffect(() => {
    setSelectedImgIdx(0);
    setBrokenUrls({});
    setZoom(1);
    setFullscreen(false);
    setError(null);
    setDetail(null);

    if (!target || target.kind !== 'spl') {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetch(`/api/medicines/detail?setid=${encodeURIComponent(target.setid)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to fetch official label data.');
        return (await res.json()) as LiveMedicineDetail;
      })
      .then((json) => {
        if (!cancelled) setDetail(json);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Official NIH DailyMed label details could not be loaded right now. Use the official source link below.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target]);

  if (!target) return null;

  // Build image list
  const images: LiveDetailImage[] =
    target.kind === 'device'
      ? target.device.imageUrl
        ? [
            {
              name: target.device.id,
              label: target.device.imageAttribution || 'Verified photograph',
              url: target.device.imageUrl,
            },
          ]
        : []
      : detail && detail.images.length > 0
      ? detail.images
      : target.curated?.primaryImageName
      ? [
          {
            name: target.curated.primaryImageName,
            label: 'Primary packaging label',
            url: `/api/medicines/image?setid=${encodeURIComponent(target.setid)}&name=${encodeURIComponent(target.curated.primaryImageName)}`,
          },
        ]
      : [];

  const activeImg = images[selectedImgIdx] ?? null;
  const activeImgBroken = activeImg ? Boolean(brokenUrls[activeImg.url]) : true;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const next = Math.min(4, Math.max(1, pinchStartZoomRef.current * (dist / pinchStartDistRef.current)));
      setZoom(Number(next.toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  const title =
    target.kind === 'device'
      ? lang === 'te'
        ? target.device.nameTe
        : target.device.nameEn
      : target.curated
      ? lang === 'te'
        ? target.curated.displayNameTe
        : target.curated.displayName
      : detail?.brandName || target.fallbackTitle || t.infoUnavailable;

  const sourceUrl =
    target.kind === 'device'
      ? target.device.sourceUrl
      : detail?.sourceUrl ||
        target.curated?.sourceUrl ||
        `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(target.setid)}`;

  const sourceName =
    target.kind === 'device'
      ? target.device.sourceName
      : detail?.sourceName || target.curated?.sourceName || 'NIH DailyMed (U.S. NLM)';

  const lastVerified =
    target.kind === 'device'
      ? target.device.lastVerified
      : detail?.lastUpdated && detail.lastUpdated !== 'Information unavailable'
      ? detail.lastUpdated
      : target.curated?.lastVerified || t.infoUnavailable;

  const isInjection =
    target.kind === 'spl' &&
    Boolean(target.curated?.isInjectionReference || /injection|vial|ampule|ampoule/i.test(title));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`relative w-full bg-white border border-[#D2E8EE] shadow-2xl overflow-hidden flex flex-col ${
          fullscreen ? 'max-w-none h-full rounded-none' : 'max-w-4xl max-h-[92vh] rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 bg-[#F3FAFD] border-b border-[#D2E8EE] shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#008B89]">
              {target.kind === 'device'
                ? target.device.capacityOrSize
                  ? `Medical Device · ${target.device.capacityOrSize}`
                  : 'Medical Device Reference'
                : target.curated?.fluidCode
                ? `IV Fluid · ${target.curated.fluidCode}`
                : 'Official Product & Label Reference'}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#152C37] leading-snug mt-0.5 truncate">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFullscreen((f) => !f)}
              className="min-w-[38px] min-h-[38px] rounded-lg bg-white border border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2] flex items-center justify-center cursor-pointer"
              title={t.fullscreen}
              aria-label={t.fullscreen}
            >
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[38px] min-h-[38px] rounded-lg bg-white border border-[#D2E8EE] text-[#152C37] hover:bg-red-50 hover:text-red-700 flex items-center justify-center cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-5 flex-1">
          {/* Safety Warning Strip */}
          {isInjection ? (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>High-alert reference:</strong> {t.injectionWarning}
              </span>
            </div>
          ) : (
            <div className="rounded-xl bg-[#EAF6FB] border border-[#008B89]/25 px-3.5 py-2 text-xs text-[#152C37] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
              <span>{t.safetyBanner}</span>
            </div>
          )}

          {/* Authentic Front / Back / Side Packaging Photo Viewer with Zoom + Pinch */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#07585E]">
                {t.frontBackPhotos}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  aria-label={t.zoomOut}
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-[#4C6771] min-w-[44px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))))}
                  className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  aria-label={t.zoomIn}
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                {zoom > 1 && (
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    aria-label="Reset zoom"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div
              className={`relative rounded-xl border border-[#D2E8EE] bg-slate-950/95 overflow-auto flex items-center justify-center ${
                fullscreen ? 'min-h-[50vh] max-h-[65vh]' : 'h-[260px] sm:h-[360px]'
              }`}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {activeImg && !activeImgBroken ? (
                <img
                  src={activeImg.url}
                  alt={`${title} — ${activeImg.label}`}
                  onError={() => setBrokenUrls((b) => ({ ...b, [activeImg.url]: true }))}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="max-h-full max-w-full object-contain transition-transform duration-150 select-none bg-white rounded"
                />
              ) : (
                <div className="p-6 text-center text-slate-200 max-w-md space-y-2">
                  <ImageOff className="w-9 h-9 mx-auto text-slate-400" />
                  <p className="text-sm font-bold">{t.infoUnavailable}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {target.kind === 'device'
                      ? target.device.imageSourceNote
                      : t.photoUnavailable}
                  </p>
                </div>
              )}
            </div>

            {/* Thumbnail Strip (Front / Back / Side Packaging Views) */}
            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => {
                      setSelectedImgIdx(idx);
                      setZoom(1);
                    }}
                    className={`shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 bg-white cursor-pointer transition-all ${
                      idx === selectedImgIdx
                        ? 'border-[#008B89] ring-2 ring-[#008B89]/25'
                        : 'border-[#D2E8EE] opacity-80 hover:opacity-100'
                    }`}
                    title={img.label}
                  >
                    <img
                      src={img.url}
                      alt={img.label}
                      className="w-full h-full object-contain"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
            {activeImg && !activeImgBroken && (
              <p className="text-[11px] text-[#4C6771]">
                {activeImg.label} · Pinch or use zoom buttons to inspect printed strength, manufacturer, and package markings.
              </p>
            )}
          </section>

          {/* Loading Official openFDA Label */}
          {loading && (
            <div className="rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-4 flex items-center gap-2.5 text-sm text-[#07585E] font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#008B89]" />
              <span>Loading official NIH DailyMed &amp; FDA prescribing label…</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Device Specifications */}
          {target.kind === 'device' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoRow label="Device Type" value={target.device.deviceType} />
              <InfoRow label="Capacity / Size" value={target.device.capacityOrSize || t.infoUnavailable} />
              <InfoRow label="Intended Uses" value={target.device.intendedUses} full />
              <InfoRow label="Sterility Status" value={target.device.sterilityStatus} />
              <InfoRow label="Single-Use vs Reusable" value={target.device.reusability} />
              <InfoRow label="Safety Precautions" value={target.device.safetyPrecautions} full highlight />
            </div>
          ) : (
            /* Medicine / IV Fluid / Injection Specifications */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoRow
                label="Brand Name"
                value={showVal(detail?.brandName || target.curated?.brandName, t.infoUnavailable)}
              />
              <InfoRow
                label="Generic Name"
                value={showVal(detail?.genericName || target.curated?.genericName, t.infoUnavailable)}
              />
              <InfoRow
                label="Manufacturer"
                value={showVal(detail?.manufacturer || target.curated?.manufacturer || target.fallbackManufacturer, t.infoUnavailable)}
              />
              <InfoRow
                label="Drug Classification"
                value={showVal(detail?.drugClass || target.curated?.drugClass, t.infoUnavailable)}
              />
              <InfoRow
                label="Approved Routes"
                value={showVal(detail?.routes || target.curated?.approvedRoutes, t.infoUnavailable)}
              />
              <InfoRow
                label={t.prescriptionLabel}
                value={showVal(target.curated?.prescriptionRequired || detail?.productType, t.infoUnavailable)}
              />
              {target.curated?.composition && (
                <InfoRow label="Composition" value={target.curated.composition} full />
              )}
              {target.curated?.packageVolume && (
                <InfoRow label="Package Volume" value={target.curated.packageVolume} full />
              )}
              <InfoRow
                label="Labeled Strength & Concentration"
                value={showVal(detail?.strengthOrPackaging || target.curated?.labeledStrength, t.infoUnavailable)}
                full
              />
              <InfoRow
                label="Official Indications & Uses"
                value={showVal(detail?.indications || target.curated?.clinicalUses, t.infoUnavailable)}
                full
              />
              {target.curated?.monitoringInfo && (
                <InfoRow label="Clinical Monitoring" value={target.curated.monitoringInfo} full />
              )}
              <InfoRow
                label="Side Effects / Adverse Reactions"
                value={showVal(detail?.sideEffects || target.curated?.precautionsAndRisks, t.infoUnavailable)}
                full
              />
              <InfoRow
                label="Contraindications"
                value={showVal(detail?.contraindications, t.infoUnavailable)}
                full
              />
              <InfoRow
                label="Warnings & Allergy Precautions"
                value={showVal(detail?.warningsAndAllergies || target.curated?.precautionsAndRisks, t.infoUnavailable)}
                full
                highlight
              />
              <InfoRow
                label="Drug Interactions"
                value={showVal(detail?.drugInteractions, t.infoUnavailable)}
                full
              />
              <InfoRow
                label="Storage Instructions"
                value={showVal(detail?.storage, t.infoUnavailable)}
                full
              />
            </div>
          )}

          {/* Official Source Citation & Verification Date */}
          <div className="rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 text-xs text-[#4C6771]">
              <p className="font-bold text-[#152C37]">
                {t.officialSource}: <span className="font-semibold text-[#07585E]">{sourceName}</span>
              </p>
              <p>
                {t.lastVerified}: <strong>{lastVerified}</strong>
              </p>
            </div>
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#07585E] whitespace-nowrap"
            >
              <span>Open Official Source</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

const InfoRow: React.FC<{
  label: string;
  value: string;
  full?: boolean;
  highlight?: boolean;
}> = ({ label, value, full, highlight }) => (
  <div
    className={`rounded-xl border p-3 ${full ? 'sm:col-span-2' : ''} ${
      highlight
        ? 'bg-amber-50/70 border-amber-200'
        : 'bg-[#F8FCFE] border-[#D2E8EE]'
    }`}
  >
    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#07585E] mb-1">
      {label}
    </div>
    <p className="text-xs sm:text-[13px] text-[#152C37] leading-relaxed whitespace-pre-line">
      {value}
    </p>
  </div>
);
