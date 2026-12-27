import type { LayerId, ViewSide } from './types';
import {
  getContoursForAtlasProfile,
  type AtlasAgeSlug,
  type AtlasProportionGroup,
  type ContourPolygonRegion,
} from './atlasRegions';
import type { ManifestAgeGroup, ManifestSex } from './assetManifest';

export type AtlasClinicalReviewStatus =
  | 'pending_independent_clinical_review'
  | 'missing_asset'
  | 'clinically_reviewed';

export interface StrictAtlasEntry {
  /** Exact key format: `${ageSlug}/${sex}/${view}/${layer}`, e.g. `early-childhood/female/back/bones` */
  manifestKey: string;
  ageGroup: ManifestAgeGroup;
  ageSlug: AtlasAgeSlug;
  sex: ManifestSex;
  view: ViewSide;
  layer: LayerId;
  /** Real file path on disk, or null when missing. NEVER substitutes another age/sex/view/layer. */
  assetPath: string | null;
  widthPx: number | null;
  heightPx: number | null;
  sha256Prefix: string | null;
  source: string;
  license: string;
  sourceUrl?: string;
  clinicalReviewStatus: AtlasClinicalReviewStatus;
  /** Only true when genuinely reviewed by an independent clinician (NEVER fabricated). */
  clinicallyApproved: false;
  alt: string;
  title: string;
  missingReason?: string;
  regions: ContourPolygonRegion[];
}

export const AGE_GROUP_TO_SLUG: Record<ManifestAgeGroup, AtlasAgeSlug> = {
  early_childhood: 'early-childhood',
  childhood: 'childhood',
  teenager: 'teenager',
  young_adult: 'young-adult',
  middle_adult: 'middle-adult',
  older_adult: 'older-adult',
  advanced_older_adult: 'advanced-older-adult',
};

export const ALL_ATLAS_AGES: ManifestAgeGroup[] = [
  'early_childhood',
  'childhood',
  'teenager',
  'young_adult',
  'middle_adult',
  'older_adult',
  'advanced_older_adult',
];

export const ALL_ATLAS_SEXES: ManifestSex[] = ['male', 'female'];
export const ALL_ATLAS_VIEWS: ViewSide[] = ['front', 'back'];
export const ALL_ATLAS_LAYERS: LayerId[] = [
  'overview',
  'bones',
  'muscles',
  'nerves',
  'skin',
  'organs',
  'vessels',
];

export const REQUIRED_FULL_BODY_ATLAS_COUNT =
  ALL_ATLAS_AGES.length *
  ALL_ATLAS_SEXES.length *
  ALL_ATLAS_VIEWS.length *
  ALL_ATLAS_LAYERS.length; // 196

interface VerifiedDiskAssetMeta {
  assetPath: string;
  widthPx: number;
  heightPx: number;
  sha256Prefix: string;
  source: string;
  license: string;
  sourceUrl?: string;
  title: string;
  alt: string;
}

/**
 * STRICTLY unique, decoded, verified files currently on disk.
 * Zero duplicate bytes across slots; zero cross-age/cross-sex/cross-layer fallbacks.
 * Intentionally excludes `atlas/body_muscles_back.jpg` from `back/muscles` because it
 * contains an anterior view and must not be falsely presented as posterior muscles.
 */
const VERIFIED_UNIQUE_SLOTS: Record<string, VerifiedDiskAssetMeta> = {
  // --- OVERVIEW (12 unique clinical studio plates) ---
  'early-childhood/male/front/overview': {
    assetPath: '/src/assets/images/model_early_child_male_front_1798188583794.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '8ac85f49c184',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Early Childhood (2–5 yrs) · Male (Front) · Overview',
    alt: 'Early childhood (2–5 yrs) male anterior full-body clothed studio reference',
  },
  'early-childhood/male/back/overview': {
    assetPath: '/src/assets/images/early_child_male_back_clinical_1798192668853.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '3a593e67f7c9',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Early Childhood (2–5 yrs) · Male (Back) · Overview',
    alt: 'Early childhood (2–5 yrs) male posterior full-body clothed studio reference',
  },
  'childhood/male/front/overview': {
    assetPath: '/src/assets/images/childhood_male_front_clinical_1798192885603.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: 'e4e1da1cfa54',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Childhood (6–12 yrs) · Male (Front) · Overview',
    alt: 'Childhood (6–12 yrs) male anterior full-body clothed studio reference',
  },
  'childhood/female/front/overview': {
    assetPath: '/src/assets/images/model_child_female_front_1798188581595.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '357e11c22392',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Childhood (6–12 yrs) · Female (Front) · Overview',
    alt: 'Childhood (6–12 yrs) female anterior full-body clothed studio reference',
  },
  'teenager/male/front/overview': {
    assetPath: '/src/assets/images/model_teen_male_front_1798188583450.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '57a0bd0186de',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Teenager (13–17 yrs) · Male (Front) · Overview',
    alt: 'Teenager (13–17 yrs) male anterior full-body clothed studio reference',
  },
  'young-adult/male/front/overview': {
    assetPath: '/src/assets/images/ya_male_front_clinical_1798190570675.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '618c418cbc50',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult (18–39 yrs) · Male (Front) · Overview',
    alt: 'Young adult male anterior full-body clinical studio reference',
  },
  'young-adult/male/back/overview': {
    assetPath: '/src/assets/images/ya_male_back_clinical_1798190571411.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '85e710d2aeb7',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult (18–39 yrs) · Male (Back) · Overview',
    alt: 'Young adult male posterior full-body clinical studio reference',
  },
  'young-adult/female/front/overview': {
    assetPath: '/src/assets/images/ya_female_front_clinical_1798190571649.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: 'bcab8790a89a',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult (18–39 yrs) · Female (Front) · Overview',
    alt: 'Young adult female anterior full-body clinical studio reference',
  },
  'young-adult/female/back/overview': {
    assetPath: '/src/assets/images/ya_female_back_clinical_1798192671241.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '6494e6e676df',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult (18–39 yrs) · Female (Back) · Overview',
    alt: 'Young adult female posterior full-body clinical studio reference',
  },
  'middle-adult/female/front/overview': {
    assetPath: '/src/assets/images/model_mid_adult_female_front_1798188584399.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '165544918b0e',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Middle-aged Adult (40–59 yrs) · Female (Front) · Overview',
    alt: 'Middle-aged adult female anterior full-body clinical studio reference',
  },
  'older-adult/male/front/overview': {
    assetPath: '/src/assets/images/model_older_adult_male_front_1798188584019.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '87e187de6e07',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Older Adult (60–74 yrs) · Male (Front) · Overview',
    alt: 'Older adult male anterior full-body clinical studio reference',
  },
  'advanced-older-adult/female/front/overview': {
    assetPath: '/src/assets/images/model_senior75_female_front_1798188584768.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '1d6aa830ea28',
    source: 'AnatoScan AI Generated Studio Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Advanced Older Adult (75+ yrs) · Female (Front) · Overview',
    alt: 'Advanced older adult female anterior full-body clinical studio reference',
  },

  // --- YOUNG ADULT MALE INTERNAL LAYERS (11 unique files; back/muscles intentionally excluded as mislabeled anterior) ---
  'young-adult/male/front/bones': {
    assetPath: '/src/assets/images/atlas/body_skeleton_front.png',
    widthPx: 530,
    heightPx: 1024,
    sha256Prefix: '5ac6f5baa2b7',
    source: 'Wikimedia Commons',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Human_skeleton_front_en.svg',
    title: 'Young Adult · Male (Front) · Bones',
    alt: 'Full-body anterior human skeleton from skull to feet on crisp white background',
  },
  'young-adult/male/back/bones': {
    assetPath: '/src/assets/images/atlas/body_skeleton_back.png',
    widthPx: 530,
    heightPx: 1024,
    sha256Prefix: '9f537ed63920',
    source: 'Wikimedia Commons',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Human_skeleton_back_en.svg',
    title: 'Young Adult · Male (Back) · Bones',
    alt: 'Full-body posterior human skeleton showing spine, scapulae, pelvis, and limbs',
  },
  'young-adult/male/front/muscles': {
    assetPath: '/src/assets/images/atlas/body_muscles_front.jpg',
    widthPx: 899,
    heightPx: 1024,
    sha256Prefix: 'a808898d2a1a',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:1105_Anterior_and_Posterior_Views_of_Muscles.jpg',
    title: 'Young Adult · Male (Front) · Muscles',
    alt: 'Full-body anterior human muscular system reference plate',
  },
  'young-adult/male/front/nerves': {
    assetPath: '/src/assets/images/atlas/body_nerves.jpg',
    widthPx: 841,
    heightPx: 760,
    sha256Prefix: '9da32c6ca789',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:1201_Overview_of_Nervous_System.jpg',
    title: 'Young Adult · Male (Front) · Nerves',
    alt: 'Anterior central and peripheral nervous system reference plate',
  },
  'young-adult/male/back/nerves': {
    assetPath: '/src/assets/images/body_nerves_back_1798125468816.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '183826f8511a',
    source: 'AnatoScan AI Generated Atlas (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult · Male (Back) · Nerves',
    alt: 'Posterior full-body nervous system showing spinal cord and sciatic pathways',
  },
  'young-adult/male/front/skin': {
    assetPath: '/src/assets/images/body_skin_realistic_1798031435486.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: 'a678c9a9cf10',
    source: 'AnatoScan AI Generated Atlas (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult · Male (Front) · Skin',
    alt: 'Full-body anterior integumentary/skin reference plate (distinct bytes from overview)',
  },
  'young-adult/male/back/skin': {
    assetPath: '/src/assets/images/body_skin_back_1798125488730.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '8f1ba3d45154',
    source: 'AnatoScan AI Generated Atlas (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult · Male (Back) · Skin',
    alt: 'Full-body posterior integumentary/skin reference plate (distinct bytes from overview)',
  },
  'young-adult/male/front/organs': {
    assetPath: '/src/assets/images/atlas/body_organs.png',
    widthPx: 960,
    heightPx: 854,
    sha256Prefix: '203038703ca3',
    source: 'Wikimedia Commons',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Human_body_diagrams.png',
    title: 'Young Adult · Male (Front) · Organs',
    alt: 'Anterior internal organs plate showing brain, lungs, heart, liver, stomach, and intestines',
  },
  'young-adult/male/back/organs': {
    assetPath: '/src/assets/images/body_organs_back_1798125508150.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: '89b1db323ca5',
    source: 'AnatoScan AI Generated Atlas (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult · Male (Back) · Organs',
    alt: 'Posterior internal organs cutaway highlighting kidneys, lungs, and retroperitoneal anatomy',
  },
  'young-adult/male/front/vessels': {
    assetPath: '/src/assets/images/atlas/body_vessels.png',
    widthPx: 463,
    heightPx: 1024,
    sha256Prefix: 'b55b083c46b1',
    source: 'Wikimedia Commons',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Circulatory_System_en.svg',
    title: 'Young Adult · Male (Front) · Blood Vessels',
    alt: 'Full-body anterior arterial and venous circulatory system plate',
  },
  'young-adult/male/back/vessels': {
    assetPath: '/src/assets/images/body_vessels_back_1798125471312.jpg',
    widthPx: 765,
    heightPx: 1024,
    sha256Prefix: 'f0e32cc14dba',
    source: 'AnatoScan AI Generated Atlas (provisional, unreviewed)',
    license: 'Project Educational Asset',
    title: 'Young Adult · Male (Back) · Blood Vessels',
    alt: 'Posterior full-body arterial and venous circulatory system plate',
  },
};

function proportionForAge(ageGroup: ManifestAgeGroup): AtlasProportionGroup {
  if (ageGroup === 'early_childhood') return 'early_childhood';
  if (ageGroup === 'childhood') return 'childhood';
  return 'adult';
}

export function makeManifestKey(
  ageGroup: ManifestAgeGroup,
  sex: ManifestSex,
  view: ViewSide,
  layer: LayerId
): string {
  return `${AGE_GROUP_TO_SLUG[ageGroup]}/${sex}/${view}/${layer}`;
}

export const STRICT_ATLAS_MANIFEST_196: Record<string, StrictAtlasEntry> = (() => {
  const map: Record<string, StrictAtlasEntry> = {};
  for (const ageGroup of ALL_ATLAS_AGES) {
    const ageSlug = AGE_GROUP_TO_SLUG[ageGroup];
    const prop = proportionForAge(ageGroup);
    for (const sex of ALL_ATLAS_SEXES) {
      for (const view of ALL_ATLAS_VIEWS) {
        const contours = getContoursForAtlasProfile(prop, view);
        for (const layer of ALL_ATLAS_LAYERS) {
          const manifestKey = `${ageSlug}/${sex}/${view}/${layer}`;
          const verified = VERIFIED_UNIQUE_SLOTS[manifestKey];
          if (verified) {
            map[manifestKey] = {
              manifestKey,
              ageGroup,
              ageSlug,
              sex,
              view,
              layer,
              assetPath: verified.assetPath,
              widthPx: verified.widthPx,
              heightPx: verified.heightPx,
              sha256Prefix: verified.sha256Prefix,
              source: verified.source,
              license: verified.license,
              sourceUrl: verified.sourceUrl,
              clinicalReviewStatus: 'pending_independent_clinical_review',
              clinicallyApproved: false,
              alt: verified.alt,
              title: verified.title,
              regions: contours,
            };
          } else {
            map[manifestKey] = {
              manifestKey,
              ageGroup,
              ageSlug,
              sex,
              view,
              layer,
              assetPath: null,
              widthPx: null,
              heightPx: null,
              sha256Prefix: null,
              source: 'Missing — exact age/sex/view/layer plate not yet curated',
              license: 'N/A',
              clinicalReviewStatus: 'missing_asset',
              clinicallyApproved: false,
              alt: `Missing ${manifestKey} anatomical atlas plate`,
              title: `${manifestKey} (missing)`,
              missingReason:
                manifestKey === 'young-adult/male/back/muscles'
                  ? 'Existing atlas/body_muscles_back.jpg depicts an anterior muscular view and was excluded to prevent anatomical mislabeling.'
                  : `No exact reviewed ${layer} plate exists yet for ${ageSlug} / ${sex} / ${view}. Adult male plates are never substituted.`,
              regions: [],
            };
          }
        }
      }
    }
  }
  return map;
})();

export function getStrictAtlasEntry(
  ageGroup: ManifestAgeGroup,
  sex: ManifestSex,
  view: ViewSide,
  layer: LayerId
): StrictAtlasEntry {
  const key = makeManifestKey(ageGroup, sex, view, layer);
  return STRICT_ATLAS_MANIFEST_196[key];
}

export function getStrictAtlasCoverageSummary() {
  const entries = Object.values(STRICT_ATLAS_MANIFEST_196);
  const available = entries.filter((e) => Boolean(e.assetPath));
  const missing = entries.filter((e) => !e.assetPath);
  const clinicallyReviewed = entries.filter((e) => e.clinicallyApproved);
  return {
    required: entries.length,
    available: available.length,
    missing: missing.length,
    clinicallyReviewed: clinicallyReviewed.length,
    availableKeys: available.map((e) => e.manifestKey),
    missingKeys: missing.map((e) => e.manifestKey),
  };
}
