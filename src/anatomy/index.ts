import { BODY_REGIONS } from './data/regions';
import { ORGANS_DATA } from './data/organs';
import { STRUCTURES_DATA } from './data/structures';
import { ACCURATE_COUNTS_CONTEXT, ANATOMY_SOURCES, ELEVEN_ORGAN_SYSTEMS, LAYER_LABELS, SOURCE_MAP } from './sources';
import type { BodyRegion, CoverageReport, LayerId, OrganData, StructureEntry } from './types';

export { BODY_REGIONS, ORGANS_DATA, STRUCTURES_DATA, ANATOMY_SOURCES, ELEVEN_ORGAN_SYSTEMS, LAYER_LABELS, SOURCE_MAP };

export const REGION_MAP: Record<string, BodyRegion> = Object.fromEntries(
  BODY_REGIONS.map((r) => [r.id, r])
);

export const ORGAN_MAP: Record<string, OrganData> = Object.fromEntries(
  ORGANS_DATA.map((o) => [o.id, o])
);

export interface SearchResultItem {
  kind: 'structure' | 'region' | 'organ';
  id: string;
  title: string;
  subtitle: string;
  regionId: string;
  organId?: string;
  layer: LayerId;
  matchBadge: string;
}

export function searchAnatomy(query: string): SearchResultItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const results: SearchResultItem[] = [];

  for (const s of STRUCTURES_DATA) {
    const hay = `${s.name} ${s.latinName ?? ''} ${s.synonyms.join(' ')} ${s.system} ${s.summary}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        kind: 'structure',
        id: s.id,
        title: s.name,
        subtitle: s.latinName ? `${s.latinName} · ${s.layer}` : s.layer,
        regionId: s.regionId,
        layer: s.layer,
        matchBadge: s.layer,
      });
    }
  }

  for (const o of ORGANS_DATA) {
    const hay = `${o.name} ${o.latinName} ${o.summary} ${o.pins.map((p) => p.label).join(' ')}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        kind: 'organ',
        id: o.id,
        title: o.name,
        subtitle: `Organ cutaway · ${o.latinName}`,
        regionId: o.regionId,
        organId: o.id,
        layer: 'organs',
        matchBadge: 'Organ',
      });
    }
  }

  for (const r of BODY_REGIONS) {
    const hay = `${r.name} ${r.shortLabel} ${r.keyStructures.join(' ')} ${r.summary}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        kind: 'region',
        id: r.id,
        title: r.name,
        subtitle: r.keyStructures.slice(0, 3).join(', '),
        regionId: r.id,
        organId: r.organId,
        layer: 'overview',
        matchBadge: 'Region',
      });
    }
  }

  // Sort exact prefix matches first
  return results
    .sort((a, b) => {
      const aStarts = a.title.toLowerCase().startsWith(q) ? 0 : 1;
      const bStarts = b.title.toLowerCase().startsWith(q) ? 0 : 1;
      return aStarts - bStarts || a.title.localeCompare(b.title);
    })
    .slice(0, 30);
}

export function getCoverageReport(): CoverageReport {
  return {
    cataloguedRegions: BODY_REGIONS.length,
    cataloguedStructures: STRUCTURES_DATA.length,
    cataloguedOrgans: ORGANS_DATA.length,
    cataloguedSystems: ELEVEN_ORGAN_SYSTEMS.length,
    adultReferenceCounts: ACCURATE_COUNTS_CONTEXT,
    limitations: [
      'This educational preview includes a curated representative inventory — NOT the complete Terminologia Anatomica list of thousands of named structures.',
      'Visuals are honest 2D illustrated atlases rather than segmented, medically licensed 3D glTF/GLB models.',
      'Regional and symptom text requires formal clinician review prior to any real-world patient deployment.',
    ],
  };
}

export function validateAnatomyDataset(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const regionIds = new Set(BODY_REGIONS.map((r) => r.id));
  for (const s of STRUCTURES_DATA) {
    if (!regionIds.has(s.regionId)) {
      errors.push(`Structure "${s.id}" references missing region "${s.regionId}"`);
    }
  }
  for (const o of ORGANS_DATA) {
    if (!regionIds.has(o.regionId)) {
      errors.push(`Organ "${o.id}" references missing region "${o.regionId}"`);
    }
  }
  for (const r of BODY_REGIONS) {
    if (r.subRegionIds) {
      for (const sub of r.subRegionIds) {
        if (!regionIds.has(sub)) {
          errors.push(`Region "${r.id}" references missing subRegion "${sub}"`);
        }
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function getStructuresByRegion(regionId: string): StructureEntry[] {
  return STRUCTURES_DATA.filter((s) => s.regionId === regionId);
}

export function getOppositeRegionId(regionId: string): string | null {
  if (regionId.endsWith('_right')) {
    const candidate = regionId.replace(/_right$/, '_left');
    return REGION_MAP[candidate] ? candidate : null;
  }
  if (regionId.endsWith('_left')) {
    const candidate = regionId.replace(/_left$/, '_right');
    return REGION_MAP[candidate] ? candidate : null;
  }
  return null;
}
