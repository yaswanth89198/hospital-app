import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, Info, MapPin, X } from 'lucide-react';
import { ORGANS_DATA, SOURCE_MAP } from '../anatomy';
import { ORGAN_ASSETS, ANATOMY_TEACHING_LAB_BG } from '../anatomy/assetManifest';
import { ORGAN_SPECIFIC_TABS } from '../anatomy/structureTabs';
import type { OrganData, OrganViewId } from '../anatomy/types';
import { AtlasImage } from './AtlasImage';

interface OrganDetailViewProps {
  organ: OrganData;
  onBack: () => void;
  onSelectOrgan: (organId: string) => void;
}

/**
 * Marker-free Organ Detail View.
 * Zero numbered badges, dots, or pins. Structures are selected directly via invisible
 * hover/tap hit regions aligned over the realistic organ image. Desktop hover highlights
 * the region and previews its full details immediately; click/tap locks selection.
 */
export const OrganDetailView: React.FC<OrganDetailViewProps> = ({
  organ,
  onBack,
  onSelectOrgan,
}) => {
  const pair = ORGAN_ASSETS[organ.id];
  const views = useMemo(() => pair?.views ?? [], [pair]);
  const [activeViewId, setActiveViewId] = useState<OrganViewId>('primary');
  const [showInfo, setShowInfo] = useState(false);

  const activeView = useMemo(
    () => views.find((v) => v.id === activeViewId) ?? views[0],
    [views, activeViewId]
  );

  // Invisible hit regions belonging strictly to the currently active organ view
  const viewStructures = useMemo(
    () => organ.pins.filter((p) => p.view === (activeView?.id ?? 'primary')),
    [organ.pins, activeView]
  );

  const [selectedId, setSelectedId] = useState<string>(viewStructures[0]?.id ?? '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    setActiveViewId('primary');
    setHoveredId(null);
  }, [organ.id]);

  useEffect(() => {
    setSelectedId((prev) =>
      viewStructures.some((p) => p.id === prev) ? prev : viewStructures[0]?.id ?? ''
    );
    setHoveredId(null);
  }, [organ.id, activeView?.id, viewStructures]);

  const activeStructure = useMemo(() => {
    const id = hoveredId || selectedId;
    return viewStructures.find((p) => p.id === id) ?? viewStructures[0];
  }, [hoveredId, selectedId, viewStructures]);

  const activeAsset = activeView?.asset ?? pair?.primary;

  // Dynamic focal zoom centered on the hovered/selected structure (no numbered overlay!)
  const cropScale = 2.25;
  const cropShiftX = activeStructure ? 50 - activeStructure.x : 0;
  const cropShiftY = activeStructure ? 50 - activeStructure.y : 0;

  return (
    <div className="space-y-4">
      {/* Top bar: Back, Organ Quick Switcher, and Info modal trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#07585E] hover:bg-white/80 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2">
          <label htmlFor="organ-jump-select" className="sr-only">
            Switch organ
          </label>
          <select
            id="organ-jump-select"
            value={organ.id}
            onChange={(e) => onSelectOrgan(e.target.value)}
            className="min-h-[38px] rounded-xl bg-white border border-[#D2E8EE] px-3 text-xs font-bold text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
          >
            {ORGANS_DATA.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowInfo(true)}
            aria-label="Organ atlas attribution and educational disclosure"
            className="w-9 h-9 rounded-full bg-white border border-[#D2E8EE] text-[#07585E] hover:bg-[#DFF3F2] flex items-center justify-center cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bright daylight anatomy plate stage with invisible direct-interaction hit zones */}
      <div
        className="rounded-2xl border border-[#D2E8EE] p-3.5 sm:p-5 shadow-sm space-y-3 bg-[#F5F3EE]"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(248,246,242,0.72) 100%), url(${ANATOMY_TEACHING_LAB_BG})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#152C37] leading-tight">
              {organ.name}
            </h1>
            <p className="text-xs text-[#4C6771] capitalize">
              {organ.latinName} · {organ.system} system · Hover or tap directly on the organ
            </p>
          </div>

          {views.length > 1 && (
            <div
              className="inline-flex p-0.5 rounded-lg text-[11px] font-semibold bg-white/95 border border-[#D2E8EE]"
              role="tablist"
              aria-label="Choose anatomical view"
            >
              {views.map((view) => {
                const isActive = view.id === activeView?.id;
                return (
                  <button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveViewId(view.id)}
                    className={`px-3 min-h-[34px] rounded-md cursor-pointer transition ${
                      isActive
                        ? 'bg-[#008B89] text-white'
                        : 'text-[#4C6771] hover:text-[#152C37]'
                    }`}
                  >
                    {view.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div
          className="relative aspect-[4/3] w-full max-w-2xl mx-auto rounded-2xl overflow-hidden bg-white border border-[#DCEEF3] shadow-sm"
          onMouseLeave={() => setHoveredId(null)}
        >
          {activeAsset ? (
            <AtlasImage
              asset={activeAsset}
              fit="contain"
              className="w-full h-full pointer-events-none select-none"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[#4C6771]">
              Atlas image unavailable
            </div>
          )}

          {/* Invisible direct-selection regions — zero numbers, dots, or pins */}
          {pair?.supportsOverlayPins &&
            viewStructures.map((part) => {
              const isSelected = selectedId === part.id;
              const isHovered = hoveredId === part.id;
              const showHighlight = isHovered || (isSelected && !hoveredId);
              return (
                <div
                  key={part.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${part.label}`}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredId(part.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === part.id ? null : prev))}
                  onClick={() => setSelectedId(part.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(part.id);
                    }
                  }}
                  style={{
                    left: `${part.x}%`,
                    top: `${part.y}%`,
                    width: '15%',
                    height: '15%',
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#48C6C2] ${
                    showHighlight
                      ? 'bg-[#48C6C2]/18 ring-2 ring-[#48C6C2]/90 shadow-[0_0_18px_rgba(72,198,194,0.4)] z-20'
                      : 'bg-transparent ring-0 z-10'
                  }`}
                />
              );
            })}
        </div>
      </div>

      {/* Dynamic Selected / Hovered Structure Details (clean magnified close-up, NO numbered overlay) */}
      {activeStructure && activeAsset && (
        <section
          key={activeStructure.id}
          aria-live="polite"
          className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs overflow-hidden"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 bg-[#F5F4F0] border-b md:border-b-0 md:border-r border-[#DCEEF3] flex items-center justify-center p-3">
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-white border border-[#E4E1D9]">
                <img
                  src={activeAsset.src}
                  alt={`Magnified view of ${activeStructure.label} in ${organ.name}`}
                  style={{
                    transform: `scale(${cropScale}) translate(${cropShiftX}%, ${cropShiftY}%)`,
                    transformOrigin: '50% 50%',
                  }}
                  className="w-full h-full object-contain pointer-events-none select-none transition-transform duration-300"
                />
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <div className="w-16 h-16 rounded-full border-2 border-[#48C6C2]/80 bg-[#48C6C2]/10" />
                </div>
              </div>
            </div>

            <div className="md:col-span-7 p-4 sm:p-5 space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#008B89]">
                  {hoveredId ? 'Previewing structure' : 'Selected structure'}
                </p>
                <h2 className="text-xl font-extrabold text-[#152C37] leading-tight">
                  {activeStructure.label}
                </h2>
                <p className="mt-1 text-sm text-[#4C6771] leading-relaxed">
                  {activeStructure.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-[#EEF5F8]">
                <div>
                  <div className="inline-flex items-center gap-1 font-bold text-[#07585E]">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Location</span>
                  </div>
                  <p className="text-[#152C37] mt-0.5 leading-relaxed">{activeStructure.location}</p>
                </div>
                <div>
                  <div className="font-bold text-[#07585E]">Function</div>
                  <p className="text-[#152C37] mt-0.5 leading-relaxed">{activeStructure.functionText}</p>
                </div>
                <div>
                  <div className="font-bold text-[#07585E]">Nerve supply</div>
                  <p className="text-[#152C37] mt-0.5 leading-relaxed">
                    {activeStructure.innervation ?? organ.nerveSupply}
                  </p>
                </div>
                <div>
                  <div className="font-bold text-[#07585E]">Blood supply</div>
                  <p className="text-[#152C37] mt-0.5 leading-relaxed">
                    {activeStructure.bloodSupply ?? organ.bloodSupply}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-[#EEF5F8]">
                <div className="text-xs font-bold text-[#07585E]">Educational explanation</div>
                <p className="text-xs text-[#4C6771] mt-0.5 leading-relaxed">
                  {activeStructure.explanation}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Structure-specific interactive tabs (strictly matched to organ; zero Bones tabs in Heart/Lungs) */}
      {(() => {
        const tabs = ORGAN_SPECIFIC_TABS[organ.id];
        if (!tabs || tabs.length === 0) return null;
        return <OrganStructureTabsBlock key={organ.id} tabs={tabs} />;
      })()}

      {/* Whole-organ overview card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 space-y-2 text-sm">
          <h3 className="font-bold text-[#152C37]">Primary functions</h3>
          <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-[#4C6771]">
            {organ.functions.map((fn) => (
              <li key={fn}>{fn}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 space-y-2 text-sm">
          <h3 className="font-bold text-[#152C37]">Key anatomy facts</h3>
          <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-[#4C6771]">
            {organ.keyFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Info / Attribution Modal */}
      {showInfo && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2542]/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="organ-info-title"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E8EE] shadow-xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 id="organ-info-title" className="text-base font-extrabold text-[#152C37]">
                Atlas Sources &amp; Limitations
              </h3>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                aria-label="Close information dialog"
                className="w-8 h-8 rounded-full bg-[#EAF6FB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#4C6771] bg-[#F3FAFD] rounded-xl p-3 border border-[#DCEEF3] space-y-1.5 leading-relaxed">
              <p>
                <strong className="text-[#152C37]">Primary plate:</strong>{' '}
                {activeAsset?.source ?? 'Educational illustration'} ({activeAsset?.license}).
                Educational illustrations are for study, not clinical photographs or diagnostic imaging.
              </p>
              <p>
                Reviewed {organ.reviewDate}. Hover or tap directly on any part of the organ to inspect its details.
              </p>
            </div>
            <div className="space-y-1.5">
              {organ.sourceIds.map((sid) => {
                const s = SOURCE_MAP[sid];
                if (!s) return null;
                return (
                  <a
                    key={sid}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#008B89] hover:text-[#07585E] block"
                  >
                    <span>
                      {s.title} ({s.organization})
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const OrganStructureTabsBlock: React.FC<{
  tabs: import('../anatomy/structureTabs').StructureTabContent[];
}> = ({ tabs }) => {
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? '');
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
  if (!active) return null;

  return (
    <section className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 sm:p-5 space-y-3">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Organ structure sections">
        {tabs.map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            role="tab"
            aria-selected={active.id === tabItem.id}
            onClick={() => setActiveId(tabItem.id)}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border transition ${
              active.id === tabItem.id
                ? 'bg-[#008B89] border-[#008B89] text-white'
                : 'bg-[#F3FAFD] border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2]'
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <h3 className="text-base font-extrabold text-[#152C37]">{active.title}</h3>
        <p className="text-xs sm:text-sm text-[#4C6771] leading-relaxed">{active.summary}</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#152C37]">
          {active.items.map((item) => (
            <li key={item} className="px-3 py-2 rounded-xl bg-[#F3FAFD] border border-[#E2EFF4]">
              {item}
            </li>
          ))}
        </ul>
        <p className="text-xs text-[#07585E] bg-[#EAF6FB] border border-[#D2E8EE] rounded-xl px-3 py-2">
          <strong>Function:</strong> {active.functionText}
        </p>
      </div>
    </section>
  );
};
