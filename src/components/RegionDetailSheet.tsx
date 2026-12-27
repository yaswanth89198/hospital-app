import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ExternalLink,
  Info,
  Layers,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getOppositeRegionId,
  LAYER_LABELS,
  REGION_MAP,
  SOURCE_MAP,
} from '../anatomy';
import { resolveRegionAsset } from '../anatomy/assetManifest';
import type { BodyRegion, LayerId } from '../anatomy/types';
import { AtlasImage } from './AtlasImage';

interface RegionDetailSheetProps {
  region: BodyRegion;
  initialLayer: LayerId;
  onClose: () => void;
  onSelectRegion: (regionId: string) => void;
  onOpenOrgan: (organId: string) => void;
  onOpenSkinCare?: () => void;
}

const HAND_DIGIT_PINS = [
  { id: 'finger_thumb', label: 'Thumb', x: 56, y: 17 },
  { id: 'finger_index', label: 'Index', x: 84, y: 37 },
  { id: 'finger_middle', label: 'Middle', x: 89, y: 51 },
  { id: 'finger_ring', label: 'Ring', x: 84, y: 65 },
  { id: 'finger_little', label: 'Little', x: 74, y: 78 },
];

const FOOT_TOE_PINS = [
  { id: 'toe_big', label: 'Big toe', x: 14, y: 71 },
  { id: 'toe_second', label: '2nd', x: 20, y: 79 },
  { id: 'toe_third', label: '3rd', x: 26, y: 83 },
  { id: 'toe_fourth', label: '4th', x: 32, y: 85 },
  { id: 'toe_fifth', label: '5th', x: 38, y: 86 },
];

export const RegionDetailSheet: React.FC<RegionDetailSheetProps> = ({
  region,
  initialLayer,
  onClose,
  onSelectRegion,
  onOpenOrgan,
  onOpenSkinCare,
}) => {
  const [activeLayer, setActiveLayer] = useState<LayerId>(
    initialLayer !== 'overview' && region.layers[initialLayer]
      ? initialLayer
      : (Object.keys(region.layers)[0] as LayerId) || 'bones'
  );
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    setActiveLayer(
      initialLayer !== 'overview' && region.layers[initialLayer]
        ? initialLayer
        : (Object.keys(region.layers)[0] as LayerId) || 'bones'
    );
  }, [region.id, region.layers, initialLayer]);

  const oppositeId = getOppositeRegionId(region.id);
  const availableLayers = LAYER_LABELS.filter(
    (l) => l.id !== 'overview' && region.layers[l.id] && region.layers[l.id]!.length > 0
  );

  const isHandContext = region.group === 'hand_finger';
  const isFootContext = region.group === 'foot_toe';
  const regionAsset =
    region.id === 'chest' && activeLayer !== 'organs'
      ? resolveRegionAsset('ribs', region.thumbnailType)
      : resolveRegionAsset(region.id, region.thumbnailType);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#07585E] hover:bg-white/80 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2">
          {oppositeId && (
            <button
              type="button"
              onClick={() => onSelectRegion(oppositeId)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-white border border-[#D2E8EE] text-xs font-semibold text-[#07585E] hover:bg-[#DFF3F2] cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{REGION_MAP[oppositeId]?.laterality}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowInfo(true)}
            aria-label="Region asset attribution and educational note"
            className="w-10 h-10 rounded-full bg-white border border-[#D2E8EE] text-[#07585E] hover:bg-[#DFF3F2] flex items-center justify-center cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main region header card with large realistic image */}
      <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 sm:p-5">
        <div className="text-xs font-medium text-[#4C6771] capitalize">{region.laterality}</div>
        <h2 className="mt-0.5 text-2xl font-bold text-[#152C37]">{region.name}</h2>
        <p className="mt-2 text-sm text-[#4C6771] leading-relaxed">{region.summary}</p>

        {isHandContext ? (
          <div className="mt-4 rounded-2xl bg-[#F5F3EE] border border-[#D2E8EE] p-3">
            <div className="relative aspect-[4/3] max-w-lg mx-auto rounded-xl overflow-hidden bg-white border border-[#DCEEF3]">
              <AtlasImage asset={regionAsset} fit="contain" className="w-full h-full" />
            </div>
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {HAND_DIGIT_PINS.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => onSelectRegion(pin.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                    region.id === pin.id
                      ? 'bg-[#008B89] border-[#008B89] text-white'
                      : 'bg-white border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2]'
                  }`}
                >
                  {REGION_MAP[pin.id]?.shortLabel ?? pin.label}
                </button>
              ))}
            </div>
          </div>
        ) : isFootContext ? (
          <div className="mt-4 rounded-2xl bg-[#F5F3EE] border border-[#D2E8EE] p-3">
            <div className="relative aspect-[4/3] max-w-lg mx-auto rounded-xl overflow-hidden bg-white border border-[#DCEEF3]">
              <AtlasImage asset={regionAsset} fit="contain" className="w-full h-full" />
            </div>
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {FOOT_TOE_PINS.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => onSelectRegion(pin.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                    region.id === pin.id
                      ? 'bg-[#008B89] border-[#008B89] text-white'
                      : 'bg-white border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2]'
                  }`}
                >
                  {REGION_MAP[pin.id]?.shortLabel ?? pin.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl overflow-hidden border border-[#DCEEF3] bg-[#F5F4F0]">
            <div className="w-full aspect-[4/3] sm:max-h-[400px] bg-white">
              <AtlasImage asset={regionAsset} fit="contain" className="w-full h-full" />
            </div>
          </div>
        )}

        {region.organId && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => onOpenOrgan(region.organId!)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-bold hover:bg-[#07585E] transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Open detailed organ view</span>
            </button>
          </div>
        )}
      </div>

      {/* Sub-regions */}
      {region.subRegionIds && !isHandContext && !isFootContext && (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4">
          <h3 className="text-sm font-bold text-[#152C37] mb-2.5">Included sub-regions</h3>
          <div className="flex flex-wrap gap-2">
            {region.subRegionIds.map((subId) => {
              const sub = REGION_MAP[subId];
              if (!sub) return null;
              return (
                <button
                  key={subId}
                  type="button"
                  onClick={() => onSelectRegion(subId)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#EAF6FB] text-[#07585E] text-sm font-semibold hover:bg-[#DFF3F2] transition-colors cursor-pointer"
                >
                  {sub.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Layer selector */}
      {availableLayers.length > 0 && (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4">
          <h3 className="text-sm font-bold text-[#152C37] mb-2.5">Structures by layer</h3>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {availableLayers.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setActiveLayer(l.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeLayer === l.id
                    ? 'bg-[#008B89] text-white'
                    : 'bg-[#EAF6FB] text-[#152C37] hover:bg-[#DFF3F2]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#152C37]">
            {(region.layers[activeLayer] ?? []).map((item) => (
              <li
                key={item}
                className="px-3 py-2 rounded-xl bg-[#F3FAFD] border border-[#E2EFF4]"
              >
                {item}
              </li>
            ))}
          </ul>
          {activeLayer === 'skin' && onOpenSkinCare && (
            <button
              type="button"
              onClick={onOpenSkinCare}
              className="mt-3 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#EAF6FB] border border-[#CBE4EB] text-xs font-bold text-[#07585E] hover:bg-[#DFF3F2] transition cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#008B89]" />
              Open Skin Care &amp; OTC Guide
            </button>
          )}
        </div>
      )}

      {/* Functions, Innervation, Circulation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4">
          <h3 className="text-sm font-bold text-[#152C37]">Key functions</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-[#4C6771] list-disc pl-4">
            {region.functions.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4">
          <h3 className="text-sm font-bold text-[#152C37]">Nerve supply</h3>
          <p className="mt-2 text-sm text-[#4C6771] leading-relaxed">{region.innervation}</p>
        </div>
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4">
          <h3 className="text-sm font-bold text-[#152C37]">Blood supply</h3>
          <p className="mt-2 text-sm text-[#4C6771] leading-relaxed">{region.circulation}</p>
        </div>
      </div>

      {/* Accessible Info / Attribution modal */}
      {showInfo && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2542]/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="region-info-title"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E8EE] shadow-xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 id="region-info-title" className="text-base font-extrabold text-[#152C37]">
                Attribution &amp; Evidence
              </h3>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                aria-label="Close info dialog"
                className="w-8 h-8 rounded-full bg-[#EAF6FB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#4C6771] bg-[#F3FAFD] rounded-xl p-3 border border-[#DCEEF3] space-y-1">
              <div className="font-semibold text-[#152C37]">{regionAsset.title}</div>
              <div>
                {regionAsset.source} ({regionAsset.license})
              </div>
              <div>Educational illustration · Reviewed {region.reviewDate}</div>
              {regionAsset.sourceUrl && (
                <a
                  href={regionAsset.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#008B89] font-semibold underline"
                >
                  Source <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <ul className="space-y-1.5">
              {region.sourceIds.map((sid) => {
                const src = SOURCE_MAP[sid];
                if (!src) return null;
                return (
                  <li key={sid}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#008B89] hover:text-[#07585E] font-medium"
                    >
                      <span>
                        {src.title} — {src.organization}
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
