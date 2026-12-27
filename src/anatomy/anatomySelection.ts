/**
 * Unified single-source-of-truth selection state and asset coverage auditor
 * for the Human Body Explorer.
 */
import type { BodyRegion, LayerId, ViewSide } from './types';
import {
  AGE_SEX_OVERVIEW_ASSETS,
  FULL_BODY_BACK_LAYER_ASSETS,
  FULL_BODY_LAYER_ASSETS,
  normalizeAgeGroupId,
  resolveRegionLayerMedia,
  type ManifestAgeGroup,
  type ManifestLegacyAgeGroup,
  type ManifestSex,
} from './assetManifest';

export interface AnatomySelection {
  ageGroup: ManifestAgeGroup;
  sex: ManifestSex;
  view: ViewSide;
  region: string;
  layer: LayerId;
}

export const ALL_AGE_GROUPS: ManifestAgeGroup[] = [
  'early_childhood',
  'childhood',
  'teenager',
  'young_adult',
  'middle_adult',
  'older_adult',
  'advanced_older_adult',
];

export const ALL_SEXES: ManifestSex[] = ['male', 'female'];
export const ALL_VIEWS: ViewSide[] = ['front', 'back'];
export const REGIONAL_LAYER_ORDER: Exclude<LayerId, 'overview'>[] = [
  'bones',
  'muscles',
  'nerves',
  'skin',
  'organs',
  'vessels',
];

const VALID_LAYERS = new Set<LayerId>([
  'overview',
  'bones',
  'muscles',
  'nerves',
  'skin',
  'organs',
  'vessels',
]);

export function normalizeAgeGroup(
  raw?: ManifestAgeGroup | ManifestLegacyAgeGroup | string
): ManifestAgeGroup {
  if (raw && (ALL_AGE_GROUPS as string[]).includes(raw)) {
    return raw as ManifestAgeGroup;
  }
  return normalizeAgeGroupId(raw as ManifestAgeGroup | ManifestLegacyAgeGroup | undefined);
}

export function normalizeSex(raw?: string): ManifestSex {
  return raw === 'female' ? 'female' : 'male';
}

export function normalizeView(raw?: string): ViewSide {
  return raw === 'back' ? 'back' : 'front';
}

export function normalizeLayer(raw?: string): LayerId {
  return raw && VALID_LAYERS.has(raw as LayerId) ? (raw as LayerId) : 'overview';
}

export function normalizeRegion(raw: string | undefined, regions: BodyRegion[]): string {
  if (raw && regions.some((r) => r.id === raw)) return raw;
  return 'head';
}

export function makeSelectionKey(sel: AnatomySelection): string {
  return `${sel.ageGroup}:${sel.sex}:${sel.view}:${sel.region}:${sel.layer}`;
}

/**
 * Lightweight stale-async guard for Explorer image probes / dynamic loads.
 */
export function createSelectionGuard() {
  let latestToken = 0;
  return {
    next(): number {
      latestToken += 1;
      return latestToken;
    },
    isCurrent(token: number): boolean {
      return token === latestToken;
    },
  };
}

const FULL_BODY_CHART_SRCS = new Set<string>([
  FULL_BODY_LAYER_ASSETS.overview.src,
  FULL_BODY_LAYER_ASSETS.skin.src,
  FULL_BODY_LAYER_ASSETS.bones.src,
  FULL_BODY_LAYER_ASSETS.muscles.src,
  FULL_BODY_LAYER_ASSETS.nerves.src,
  FULL_BODY_LAYER_ASSETS.organs.src,
  FULL_BODY_LAYER_ASSETS.vessels.src,
  FULL_BODY_BACK_LAYER_ASSETS.overview.src,
  FULL_BODY_BACK_LAYER_ASSETS.skin.src,
  FULL_BODY_BACK_LAYER_ASSETS.bones.src,
  FULL_BODY_BACK_LAYER_ASSETS.muscles.src,
  FULL_BODY_BACK_LAYER_ASSETS.nerves.src,
  FULL_BODY_BACK_LAYER_ASSETS.organs.src,
  FULL_BODY_BACK_LAYER_ASSETS.vessels.src,
  '/src/assets/images/atlas/region_axial.jpg',
  '/src/assets/images/atlas/body_muscles_dual.jpg',
  '/src/assets/images/body_overview_realistic_1797786309371.jpg',
  '/src/assets/images/body_overview_opaque_1798031417452.jpg',
  '/src/assets/images/body_overview_back_1798125468754.jpg',
  '/src/assets/images/body_skeleton_realistic_1797786307589.jpg',
  '/src/assets/images/body_muscles_realistic_1797786311023.jpg',
  '/src/assets/images/body_nerves_realistic_1797786308500.jpg',
  '/src/assets/images/body_organs_realistic_1797786310280.jpg',
  '/src/assets/images/body_vessels_realistic_1797786310863.jpg',
  '/src/assets/images/body_skin_realistic_1798031435486.jpg',
  '/src/assets/images/body_skin_back_1798125488730.jpg',
]);

export function isGenericFullBodyChartForRegion(src: string | null | undefined): boolean {
  if (!src) return false;
  return FULL_BODY_CHART_SRCS.has(src);
}

export interface CoverageAuditReport {
  overview: {
    total: number;
    filled: number;
    missing: number;
    filledKeys: string[];
    missingKeys: string[];
  };
  fullBodySystems: {
    total: number;
    brightCount: number;
    darkBgLegacyCount: number;
    darkBgKeys: string[];
    anteriorMislabelWarnings: string[];
  };
  regionalLayers: {
    totalRows: number;
    resolvedBrightCount: number;
    pendingUnavailableCount: number;
    mirroredCount: number;
    fullBodyChartViolations: string[];
    darkBgViolations: string[];
    pendingPairs: string[];
  };
}

export function buildAssetCoverageReport(regions: BodyRegion[]): CoverageAuditReport {
  const filledKeys: string[] = [];
  const missingKeys: string[] = [];

  for (const ageGroup of ALL_AGE_GROUPS) {
    for (const sex of ALL_SEXES) {
      for (const view of ALL_VIEWS) {
        const key = `${ageGroup}:${sex}:${view}`;
        if (AGE_SEX_OVERVIEW_ASSETS[key]) {
          filledKeys.push(key);
        } else {
          missingKeys.push(key);
        }
      }
    }
  }

  const allSystemLayers: LayerId[] = [
    'overview',
    'bones',
    'muscles',
    'nerves',
    'skin',
    'organs',
    'vessels',
  ];
  let brightCount = 0;
  let darkBgLegacyCount = 0;
  const darkBgKeys: string[] = [];
  const anteriorMislabelWarnings: string[] = [];

  for (const view of ALL_VIEWS) {
    const map = view === 'back' ? FULL_BODY_BACK_LAYER_ASSETS : FULL_BODY_LAYER_ASSETS;
    for (const l of allSystemLayers) {
      const a = map[l];
      if (a.isDarkBg) {
        darkBgLegacyCount += 1;
        darkBgKeys.push(`${view}:${l} -> ${a.src}`);
      } else {
        brightCount += 1;
      }
      if (view === 'back' && l === 'muscles' && a.src.includes('body_muscles_back')) {
        anteriorMislabelWarnings.push(
          'back:muscles uses atlas/body_muscles_back.jpg which contains an anterior view — explicitly labeled as anterior reference, not posterior.'
        );
      }
    }
  }

  let totalRows = 0;
  let resolvedBrightCount = 0;
  let pendingUnavailableCount = 0;
  let mirroredCount = 0;
  const fullBodyChartViolations: string[] = [];
  const darkBgViolations: string[] = [];
  const pendingPairs: string[] = [];

  for (const region of regions) {
    for (const layer of REGIONAL_LAYER_ORDER) {
      const items = region.layers[layer];
      if (!Array.isArray(items) || items.length === 0) continue;
      totalRows += 1;
      const res = resolveRegionLayerMedia(region.id, layer, 'front');
      if (!res.asset) {
        pendingUnavailableCount += 1;
        pendingPairs.push(`${region.id}:${layer}`);
        continue;
      }
      if (res.mirrorX) mirroredCount += 1;
      if (isGenericFullBodyChartForRegion(res.asset.src)) {
        fullBodyChartViolations.push(`${region.id}:${layer} -> ${res.asset.src}`);
      }
      if (res.asset.isDarkBg) {
        darkBgViolations.push(`${region.id}:${layer} -> ${res.asset.src}`);
      } else {
        resolvedBrightCount += 1;
      }
    }
  }

  return {
    overview: {
      total: ALL_AGE_GROUPS.length * ALL_SEXES.length * ALL_VIEWS.length,
      filled: filledKeys.length,
      missing: missingKeys.length,
      filledKeys,
      missingKeys,
    },
    fullBodySystems: {
      total: allSystemLayers.length * ALL_VIEWS.length,
      brightCount,
      darkBgLegacyCount,
      darkBgKeys,
      anteriorMislabelWarnings,
    },
    regionalLayers: {
      totalRows,
      resolvedBrightCount,
      pendingUnavailableCount,
      mirroredCount,
      fullBodyChartViolations,
      darkBgViolations,
      pendingPairs,
    },
  };
}
