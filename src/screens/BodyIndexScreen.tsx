import React, { useMemo, useState } from 'react';
import { ChevronRight, Info, Search, X } from 'lucide-react';
import {
  BODY_REGIONS,
  ELEVEN_ORGAN_SYSTEMS,
  getCoverageReport,
  LAYER_LABELS,
  ORGANS_DATA,
  REGION_MAP,
  searchAnatomy,
  STRUCTURES_DATA,
  type SearchResultItem,
} from '../anatomy';
import { ORGAN_ASSETS, resolveRegionAsset, type AssetAttribution } from '../anatomy/assetManifest';
import type { BodyRegion, LayerId } from '../anatomy/types';
import { AtlasImage } from '../components/AtlasImage';

interface BodyIndexScreenProps {
  onSelectResult: (item: SearchResultItem) => void;
  onOpenLayer: (layer: LayerId) => void;
}

type DisplaySectionId =
  | 'head_neck'
  | 'chest'
  | 'back_spine'
  | 'abdomen_pelvis'
  | 'upper_limb'
  | 'hand_finger'
  | 'lower_limb'
  | 'foot_toe';

const HEAD_TO_TOE_GROUPS: { id: DisplaySectionId; label: string }[] = [
  { id: 'head_neck', label: 'Head & Neck' },
  { id: 'chest', label: 'Chest & Thorax' },
  { id: 'back_spine', label: 'Back & Spine' },
  { id: 'abdomen_pelvis', label: 'Abdomen & Pelvis' },
  { id: 'upper_limb', label: 'Upper Limbs' },
  { id: 'hand_finger', label: 'Hands & Fingers' },
  { id: 'lower_limb', label: 'Lower Limbs' },
  { id: 'foot_toe', label: 'Feet & Toes' },
];

function classifySection(region: BodyRegion | undefined, organId?: string): DisplaySectionId {
  if (organId === 'heart' || organId === 'lungs' || organId === 'trachea') return 'chest';
  if (organId === 'brain' || organId === 'larynx' || organId === 'thyroid') return 'head_neck';
  if (organId === 'kidneys') return 'back_spine';
  if (
    organId === 'liver' ||
    organId === 'stomach' ||
    organId === 'small_intestine' ||
    organId === 'large_intestine' ||
    organId === 'pancreas' ||
    organId === 'spleen' ||
    organId === 'bladder'
  ) {
    return 'abdomen_pelvis';
  }
  if (!region) return 'abdomen_pelvis';
  if (region.group === 'trunk') {
    if (region.id === 'chest' || region.id === 'ribs') return 'chest';
    if (region.id === 'back' || region.id === 'spine') return 'back_spine';
    return 'abdomen_pelvis';
  }
  return region.group;
}

interface DirectoryCard {
  key: string;
  item: SearchResultItem;
  asset: AssetAttribution;
  groupId: DisplaySectionId;
  category: string;
}

export const BodyIndexScreen: React.FC<BodyIndexScreenProps> = ({
  onSelectResult,
  onOpenLayer,
}) => {
  const [query, setQuery] = useState('');
  const [layerFilter, setLayerFilter] = useState<LayerId | 'all'>('all');
  const [showCountsInfo, setShowCountsInfo] = useState(false);

  const coverage = useMemo(() => getCoverageReport(), []);

  // Build thumbnail-backed search results or full head-to-toe visual directory
  const groupedDirectory = useMemo(() => {
    const resolveAssetForItem = (item: SearchResultItem): AssetAttribution => {
      if (item.kind === 'organ' && ORGAN_ASSETS[item.id]?.primary) {
        return ORGAN_ASSETS[item.id].primary;
      }
      const region = REGION_MAP[item.regionId];
      if (region) {
        return resolveRegionAsset(region.id, region.thumbnailType);
      }
      return resolveRegionAsset('chest', 'skeletal');
    };

    const resolveGroup = (item: SearchResultItem): DisplaySectionId => {
      const region = REGION_MAP[item.regionId];
      return classifySection(region, item.kind === 'organ' ? item.id : undefined);
    };

    let cards: DirectoryCard[] = [];

    if (query.trim()) {
      const matches = searchAnatomy(query).filter(
        (r) => layerFilter === 'all' || r.layer === layerFilter
      );
      cards = matches.map((item) => ({
        key: `${item.kind}-${item.id}`,
        item,
        asset: resolveAssetForItem(item),
        groupId: resolveGroup(item),
        category: item.matchBadge,
      }));
    } else {
      // Head-to-toe regions + organs + filtered structures
      const regionCards: DirectoryCard[] =
        layerFilter === 'all'
          ? BODY_REGIONS.map((r) => ({
              key: `region-${r.id}`,
              item: {
                kind: 'region' as const,
                id: r.id,
                title: r.name,
                subtitle: r.summary,
                regionId: r.id,
                layer: 'overview' as const,
                matchBadge: 'region',
              },
              asset: resolveRegionAsset(r.id, r.thumbnailType),
              groupId: classifySection(r),
              category: r.laterality === 'midline' ? 'midline' : r.laterality,
            }))
          : [];

      const organCards: DirectoryCard[] =
        layerFilter === 'all' || layerFilter === 'organs'
          ? ORGANS_DATA.map((o) => ({
              key: `organ-${o.id}`,
              item: {
                kind: 'organ' as const,
                id: o.id,
                title: o.name,
                subtitle: `${o.latinName} · ${o.summary}`,
                regionId: o.regionId,
                organId: o.id,
                layer: 'organs' as const,
                matchBadge: 'organ',
              },
              asset: ORGAN_ASSETS[o.id]?.primary ?? resolveRegionAsset(o.regionId, 'heart'),
              groupId: classifySection(REGION_MAP[o.regionId], o.id),
              category: 'organ',
            }))
          : [];

      const structureCards: DirectoryCard[] =
        layerFilter === 'all'
          ? []
          : STRUCTURES_DATA.filter((s) => s.layer === layerFilter).map((s) => ({
              key: `structure-${s.id}`,
              item: {
                kind: 'structure' as const,
                id: s.id,
                title: s.name,
                subtitle: s.latinName ? `${s.latinName} · ${s.summary}` : s.summary,
                regionId: s.regionId,
                layer: s.layer,
                matchBadge: s.layer,
              },
              asset: resolveRegionAsset(
                s.regionId,
                REGION_MAP[s.regionId]?.thumbnailType ?? s.layer
              ),
              groupId: classifySection(REGION_MAP[s.regionId]),
              category: s.layer,
            }));

      cards = [...organCards, ...regionCards, ...structureCards];
    }

    return HEAD_TO_TOE_GROUPS.map((g) => ({
      ...g,
      items: cards.filter((c) => c.groupId === g.id),
    })).filter((g) => g.items.length > 0);
  }, [query, layerFilter]);

  const totalShown = groupedDirectory.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37]">
            Body Index
          </h1>
          <p className="text-xs sm:text-sm text-[#4C6771] mt-0.5">
            Visual directory organized from head to toes
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCountsInfo(true)}
          aria-label="Verified anatomical counts and variations"
          className="w-9 h-9 rounded-full bg-white border border-[#D2E8EE] text-[#07585E] hover:bg-[#DFF3F2] flex items-center justify-center cursor-pointer shrink-0"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search
          className="w-5 h-5 text-[#008B89] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search femur, thyroid, thumb, vagus nerve, toe…"
          aria-label="Search visual anatomy directory"
          className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-white border border-[#D2E8EE] text-[15px] text-[#152C37] placeholder:text-[#6B858F] shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#008B89]"
        />
      </div>

      {/* Category filter tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setLayerFilter('all')}
          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
            layerFilter === 'all'
              ? 'bg-[#008B89] border-[#008B89] text-white'
              : 'bg-white border-[#D2E8EE] text-[#152C37]'
          }`}
        >
          All
        </button>
        {LAYER_LABELS.filter((l) => l.id !== 'overview').map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLayerFilter(l.id)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
              layerFilter === l.id
                ? 'bg-[#008B89] border-[#008B89] text-white'
                : 'bg-white border-[#D2E8EE] text-[#152C37]'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {/* Compact verified counts strip */}
      <div className="grid grid-cols-4 gap-2 rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-3 text-center tabular-nums">
        <div>
          <div className="text-base sm:text-lg font-extrabold text-[#152C37]">206</div>
          <div className="text-[10px] sm:text-[11px] text-[#4C6771]">Bones</div>
        </div>
        <div>
          <div className="text-base sm:text-lg font-extrabold text-[#152C37]">600+</div>
          <div className="text-[10px] sm:text-[11px] text-[#4C6771]">Muscles*</div>
        </div>
        <div>
          <div className="text-base sm:text-lg font-extrabold text-[#152C37]">43</div>
          <div className="text-[10px] sm:text-[11px] text-[#4C6771]">Nerve pairs</div>
        </div>
        <div>
          <div className="text-base sm:text-lg font-extrabold text-[#152C37]">11</div>
          <div className="text-[10px] sm:text-[11px] text-[#4C6771]">Systems</div>
        </div>
      </div>

      {/* Head-to-toe visual thumbnail grid */}
      {totalShown === 0 ? (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-8 text-center text-sm text-[#4C6771]">
          No anatomy entries match “{query}” under this category.
        </div>
      ) : (
        <div className="space-y-5">
          {groupedDirectory.map((section) => (
            <section key={section.id} aria-labelledby={`idx-group-${section.id}`}>
              <div className="flex items-center justify-between mb-2">
                <h2
                  id={`idx-group-${section.id}`}
                  className="text-base font-extrabold text-[#152C37]"
                >
                  {section.label}
                </h2>
                <span className="text-xs font-medium text-[#4C6771]">
                  {section.items.length}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {section.items.map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => onSelectResult(card.item)}
                    className="group rounded-2xl bg-white border border-[#D2E8EE] hover:border-[#008B89] shadow-xs overflow-hidden text-left transition-all cursor-pointer flex flex-col"
                  >
                    <div
                      className={`w-full aspect-[4/3] overflow-hidden ${
                        card.asset.isDarkBg ? 'bg-[#0B2542]' : 'bg-[#EFF7FA]'
                      }`}
                    >
                      <AtlasImage
                        asset={card.asset}
                        fit={card.asset.isDarkBg ? 'contain' : 'cover'}
                        className="w-full h-full group-hover:scale-105 transition-transform duration-200"
                      />
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-1.5 flex-1">
                      <div className="min-w-0">
                        <div className="text-xs sm:text-[13px] font-bold text-[#152C37] truncate">
                          {card.item.title}
                        </div>
                        <div className="text-[10px] text-[#07585E] capitalize truncate">
                          {card.category}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#008B89] shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 11 Organ Systems quick explorer */}
      <section aria-labelledby="eleven-systems" className="pt-2">
        <h2 id="eleven-systems" className="text-base font-extrabold text-[#152C37] mb-2">
          11 Organ Systems
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {ELEVEN_ORGAN_SYSTEMS.map((sys) => (
            <button
              key={sys.id}
              type="button"
              onClick={() => onOpenLayer(sys.primaryLayer)}
              className="rounded-2xl bg-white border border-[#D2E8EE] p-3.5 text-left hover:border-[#008B89] transition cursor-pointer"
            >
              <div className="text-sm font-bold text-[#152C37]">{sys.name}</div>
              <p className="mt-1 text-xs text-[#4C6771] leading-relaxed">{sys.summary}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Counts variation info modal */}
      {showCountsInfo && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2542]/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="counts-info-title"
          onClick={() => setShowCountsInfo(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#D2E8EE] shadow-xl p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 id="counts-info-title" className="text-base font-extrabold text-[#152C37]">
                Anatomical Counts &amp; Variations
              </h3>
              <button
                type="button"
                onClick={() => setShowCountsInfo(false)}
                aria-label="Close counts info"
                className="w-8 h-8 rounded-full bg-[#EAF6FB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-[#4C6771] leading-relaxed">
              <li>
                <strong className="text-[#152C37]">Bones (206 typical adult):</strong> Individual
                counts vary naturally due to sesamoid bones and skull suture ossicles.
              </li>
              <li>
                <strong className="text-[#152C37]">Skeletal muscles (600+):</strong> Textbooks cite
                ~600–650+ depending on whether paired muscles and sub-heads are counted separately.
              </li>
              <li>
                <strong className="text-[#152C37]">Named nerve pairs (43):</strong> 12 cranial nerve
                pairs plus 31 spinal nerve pairs.
              </li>
              <li>
                <strong className="text-[#152C37]">App inventory:</strong>{' '}
                {coverage.cataloguedRegions} body regions, {coverage.cataloguedStructures} core
                structures, and {coverage.cataloguedOrgans} interactive organs.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
