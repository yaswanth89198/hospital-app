import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Info, Layers, MapPin, X } from 'lucide-react';
import { ANATOMY_TEACHING_LAB_BG } from '../anatomy/assetManifest';
import {
  BODY_SYSTEM_LIST,
  MUSCLE_GROUPS,
  type BodySystemDetailData,
  type BodySystemDetailId,
  type MuscleGroupId,
  type MuscleLayerFilter,
} from '../data/bodySystemsData';

interface SystemDetailViewProps {
  system: BodySystemDetailData;
  onBack: () => void;
  onSelectSystem: (systemId: BodySystemDetailId) => void;
}

/**
 * Reusable interactive anatomical system & region detail view.
 * Strictly mirrors the Heart reference OrganDetailView layout:
 * - "Back to Home" navigation button
 * - Bright daylight plate stage with view tabs (Front/Back, Cutaway, etc.)
 * - Zero numbered badges obstructing the main anatomical plate (invisible direct hit zones)
 * - Side-by-side detail panel: LEFT = realistic close-up image, RIGHT = name, location,
 *   function, nerve supply, blood supply, educational explanation & verified count note.
 * - Dedicated Muscular System controls: Superficial/Deep filter + 6 regional muscle groups.
 */
export const SystemDetailView: React.FC<SystemDetailViewProps> = ({
  system,
  onBack,
  onSelectSystem,
}) => {
  const [activeViewId, setActiveViewId] = useState<string>(system.views[0]?.id ?? '');
  const [layerFilter, setLayerFilter] = useState<MuscleLayerFilter>('all');
  const [activeMuscleGroup, setActiveMuscleGroup] = useState<'all' | MuscleGroupId>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);

  const activeView = useMemo(
    () => system.views.find((v) => v.id === activeViewId) ?? system.views[0],
    [system.views, activeViewId]
  );

  // Reset selections cleanly whenever switching to another system
  useEffect(() => {
    setActiveViewId(system.views[0]?.id ?? '');
    setLayerFilter('all');
    setActiveMuscleGroup('all');
    setHoveredId(null);
  }, [system.id, system.views]);

  // All structures matching muscular filters (used in chip selector list across Front/Back)
  const filteredStructures = useMemo(() => {
    return system.structures.filter((item) => {
      if (system.isMuscular) {
        if (layerFilter !== 'all' && item.layer !== layerFilter) return false;
        if (activeMuscleGroup !== 'all' && item.muscleGroup !== activeMuscleGroup) return false;
      }
      return true;
    });
  }, [system.isMuscular, system.structures, layerFilter, activeMuscleGroup]);

  // Structures belonging strictly to the currently displayed view plate (for invisible hotspots)
  const viewStructures = useMemo(() => {
    const inView = filteredStructures.filter((item) => item.viewId === activeView?.id);
    return inView;
  }, [filteredStructures, activeView?.id]);

  const [selectedId, setSelectedId] = useState<string>(system.structures[0]?.id ?? '');

  useEffect(() => {
    setSelectedId((prev) => {
      if (filteredStructures.some((s) => s.id === prev)) return prev;
      return viewStructures[0]?.id ?? filteredStructures[0]?.id ?? '';
    });
    setHoveredId(null);
  }, [system.id, filteredStructures, viewStructures]);

  const activeStructure = useMemo(() => {
    const targetId = hoveredId || selectedId;
    return (
      filteredStructures.find((s) => s.id === targetId) ??
      viewStructures[0] ??
      filteredStructures[0] ??
      system.structures[0]
    );
  }, [hoveredId, selectedId, filteredStructures, viewStructures, system.structures]);

  const handleSelectStructure = (structureId: string) => {
    const found = system.structures.find((s) => s.id === structureId);
    if (!found) return;
    setSelectedId(found.id);
    if (found.viewId !== activeView?.id) {
      setActiveViewId(found.viewId);
    }
  };

  // Magnified focal crop coordinates when structure reuses the active plate directly
  const useDedicatedCloseUp = Boolean(activeStructure?.imageSrc);
  const closeUpPlate =
    system.views.find((v) => v.id === activeStructure?.viewId) ?? activeView;
  const cropScale = 2.15;
  const cropShiftX =
    !useDedicatedCloseUp && activeStructure?.x !== undefined ? 50 - activeStructure.x : 0;
  const cropShiftY =
    !useDedicatedCloseUp && activeStructure?.y !== undefined ? 50 - activeStructure.y : 0;

  return (
    <div className="space-y-4">
      {/* Top bar: Back to Home, quick system switcher, attribution modal trigger */}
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
          <label htmlFor="system-jump-select" className="sr-only">
            Switch body system
          </label>
          <select
            id="system-jump-select"
            value={system.id}
            onChange={(e) => onSelectSystem(e.target.value as BodySystemDetailId)}
            className="min-h-[38px] rounded-xl bg-white border border-[#D2E8EE] px-3 text-xs font-bold text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
          >
            {BODY_SYSTEM_LIST.map((sys) => (
              <option key={sys.id} value={sys.id}>
                {sys.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowInfo(true)}
            aria-label="System atlas attribution and educational disclosure"
            className="w-9 h-9 rounded-full bg-white border border-[#D2E8EE] text-[#07585E] hover:bg-[#DFF3F2] flex items-center justify-center cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bright daylight anatomy plate stage — matches Heart reference design */}
      <div
        className="rounded-2xl border border-[#D2E8EE] p-3.5 sm:p-5 shadow-sm space-y-3 bg-[#F5F3EE]"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.84) 0%, rgba(248,246,242,0.75) 100%), url(${ANATOMY_TEACHING_LAB_BG})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#152C37] leading-tight">
              {system.name}
            </h1>
            <p className="text-xs text-[#4C6771]">
              {system.latinName} · {system.subtitle} · Hover or tap directly to inspect
            </p>
          </div>

          {system.views.length > 1 && (
            <div
              className="inline-flex p-0.5 rounded-lg text-[11px] font-semibold bg-white/95 border border-[#D2E8EE] overflow-x-auto max-w-full"
              role="tablist"
              aria-label="Choose anatomical view"
            >
              {system.views.map((view) => {
                const isActive = view.id === activeView?.id;
                return (
                  <button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveViewId(view.id)}
                    className={`px-3 min-h-[34px] rounded-md cursor-pointer transition whitespace-nowrap ${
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

        {/* Dedicated Muscular System controls: Superficial / Deep filter + 6 regional groups */}
        {system.isMuscular && (
          <div className="space-y-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#07585E] mr-1">
                <Layers className="w-3.5 h-3.5" />
                <span>Layer:</span>
              </span>
              {(
                [
                  { id: 'all', label: 'All layers' },
                  { id: 'superficial', label: 'Superficial' },
                  { id: 'deep', label: 'Deep' },
                ] as { id: MuscleLayerFilter; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayerFilter(opt.id)}
                  className={`px-2.5 min-h-[30px] rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                    layerFilter === opt.id
                      ? 'bg-[#07585E] text-white border-[#07585E]'
                      : 'bg-white/95 text-[#23404B] border-[#D2E8EE] hover:bg-[#DFF3F2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div
              className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              role="tablist"
              aria-label="Filter muscles by body region"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeMuscleGroup === 'all'}
                onClick={() => setActiveMuscleGroup('all')}
                className={`px-3 min-h-[32px] rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                  activeMuscleGroup === 'all'
                    ? 'bg-[#008B89] text-white border-[#008B89]'
                    : 'bg-white/95 text-[#23404B] border-[#D2E8EE] hover:bg-[#DFF3F2]'
                }`}
              >
                All regions
              </button>
              {MUSCLE_GROUPS.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  role="tab"
                  aria-selected={activeMuscleGroup === grp.id}
                  onClick={() => setActiveMuscleGroup(grp.id)}
                  className={`px-3 min-h-[32px] rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                    activeMuscleGroup === grp.id
                      ? 'bg-[#008B89] text-white border-[#008B89]'
                      : 'bg-white/95 text-[#23404B] border-[#D2E8EE] hover:bg-[#DFF3F2]'
                  }`}
                >
                  {grp.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active anatomical image with invisible direct-interaction hotspots (zero obstructing numbers!) */}
        <div
          className="relative aspect-[4/3] w-full max-w-2xl mx-auto rounded-2xl overflow-hidden bg-white border border-[#DCEEF3] shadow-sm"
          onMouseLeave={() => setHoveredId(null)}
        >
          {activeView ? (
            <img
              src={activeView.src}
              alt={activeView.alt}
              className="w-full h-full object-contain pointer-events-none select-none"
              draggable={false}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[#4C6771]">
              Atlas image unavailable
            </div>
          )}

          {activeView?.supportsHotspots &&
            viewStructures.map((part) => {
              if (part.x === undefined || part.y === undefined) return null;
              const isSelected = selectedId === part.id;
              const isHovered = hoveredId === part.id;
              const showHighlight = isHovered || (isSelected && !hoveredId);
              return (
                <div
                  key={part.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${part.name}`}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredId(part.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === part.id ? null : prev))}
                  onClick={() => handleSelectStructure(part.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectStructure(part.id);
                    }
                  }}
                  style={{
                    left: `${part.x}%`,
                    top: `${part.y}%`,
                    width: '13%',
                    height: '13%',
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#48C6C2] ${
                    showHighlight
                      ? 'bg-[#48C6C2]/18 ring-2 ring-[#48C6C2]/90 shadow-[0_0_16px_rgba(72,198,194,0.45)] z-20'
                      : 'bg-transparent ring-0 z-10'
                  }`}
                />
              );
            })}
        </div>

        {/* Clean structure selector strip (separate from image so artwork stays unobstructed) */}
        <div className="flex flex-wrap justify-center gap-1.5 pt-1">
          {filteredStructures.length > 0 ? (
            filteredStructures.map((item) => {
              const isActive = activeStructure?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectStructure(item.id)}
                  className={`px-3 min-h-[32px] rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    isActive
                      ? 'bg-[#008B89] text-white border-[#008B89] shadow-2xs'
                      : 'bg-white/95 text-[#1D3943] border-[#D2E8EE] hover:bg-[#DFF3F2]'
                  }`}
                >
                  {item.name}
                  {item.layer ? ` · ${item.layer === 'superficial' ? 'Superficial' : 'Deep'}` : ''}
                </button>
              );
            })
          ) : (
            <p className="text-xs text-[#4C6771] py-1">
              No structures match the selected layer and region filter.
            </p>
          )}
        </div>
      </div>

      {/* Side-by-side Selected Structure Details — identical Heart reference pattern */}
      {activeStructure && closeUpPlate && (
        <section
          key={activeStructure.id}
          aria-live="polite"
          className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs overflow-hidden"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            {/* LEFT: Magnified close-up or dedicated realistic regional image */}
            <div className="md:col-span-5 bg-[#F5F4F0] border-b md:border-b-0 md:border-r border-[#DCEEF3] flex items-center justify-center p-3">
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-white border border-[#E4E1D9]">
                {useDedicatedCloseUp && activeStructure.imageSrc ? (
                  <img
                    src={activeStructure.imageSrc}
                    alt={activeStructure.imageAlt || `Close-up educational view of ${activeStructure.name}`}
                    className="w-full h-full object-contain select-none"
                    loading="lazy"
                  />
                ) : (
                  <>
                    <img
                      src={closeUpPlate.src}
                      alt={`Magnified educational view of ${activeStructure.name}`}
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
                  </>
                )}
              </div>
            </div>

            {/* RIGHT: Name, location, function, nerve supply, blood supply, explanation, count */}
            <div className="md:col-span-7 p-4 sm:p-5 space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#008B89]">
                  {hoveredId ? 'Previewing structure' : 'Selected structure'}
                  {activeStructure.layer ? ` · ${activeStructure.layer} layer` : ''}
                </p>
                <h2 className="text-xl font-extrabold text-[#152C37] leading-tight">
                  {activeStructure.name}
                </h2>
                {activeStructure.latinName && (
                  <p className="text-[11px] italic text-[#5B7580]">{activeStructure.latinName}</p>
                )}
                <p className="mt-1 text-sm text-[#4C6771] leading-relaxed">
                  {activeStructure.summary}
                </p>
                {activeStructure.countNote && (
                  <p className="mt-1.5 inline-block text-[11px] font-semibold text-[#07585E] bg-[#DFF3F2] px-2.5 py-1 rounded-lg">
                    Reference count: {activeStructure.countNote}
                  </p>
                )}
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
                  <p className="text-[#152C37] mt-0.5 leading-relaxed">{activeStructure.nerveSupply}</p>
                </div>
                <div>
                  <div className="font-bold text-[#07585E]">Blood supply</div>
                  <p className="text-[#152C37] mt-0.5 leading-relaxed">{activeStructure.bloodSupply}</p>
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

      {/* Overview cards matching Heart OrganDetailView */}
      {system.verifiedCountNote && (
        <div className="rounded-2xl bg-[#F2FAFB] border border-[#C6E0E7] px-4 py-3 text-xs text-[#07585E] leading-relaxed">
          <strong className="font-bold">Educational Count Note: </strong>
          {system.verifiedCountNote}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 space-y-2 text-sm">
          <h3 className="font-bold text-[#152C37]">Primary functions</h3>
          <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-[#4C6771]">
            {system.primaryFunctions.map((fn) => (
              <li key={fn}>{fn}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 space-y-2 text-sm">
          <h3 className="font-bold text-[#152C37]">Key anatomy facts</h3>
          <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-[#4C6771]">
            {system.keyFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Attribution & Educational Disclosure Modal */}
      {showInfo && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2542]/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="system-info-title"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E8EE] shadow-xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 id="system-info-title" className="text-base font-extrabold text-[#152C37]">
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
                <strong className="text-[#152C37]">Active plate:</strong>{' '}
                {activeView?.source ?? 'Educational illustration'} ({activeView?.license}).
              </p>
              <p>{system.sourceNote}</p>
              <p>
                Generated educational illustrations are for learning only — never patient scans, clinical diagnoses, or verified radiology imaging.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
