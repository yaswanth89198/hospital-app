/**
 * Unified single-source-of-truth selection model, normalized image-content geometry,
 * stale-request guard, and strict regional layer mapping contract for Human Body Explorer.
 */
import type { LayerId, ViewSide } from './types';
import {
  AGE_GROUP_LABELS,
  HOME_SERVICE_ASSETS,
  ORGAN_ASSETS,
  REGION_SPECIAL_ASSETS,
  normalizeAgeGroupId,
  type AssetAttribution,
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

export interface RawAnatomySelectionInput {
  ageGroup?: ManifestAgeGroup | ManifestLegacyAgeGroup;
  sex?: ManifestSex;
  view?: ViewSide;
  region?: string;
  layer?: LayerId;
}

/** Normalize route/selector values into stable canonical IDs while preserving left/right. */
export function normalizeAnatomySelection(input: RawAnatomySelectionInput): AnatomySelection {
  const rawRegion = (input.region || '').trim().toLowerCase();
  const normalizedRegion =
    rawRegion === 'left-eye' || rawRegion === 'right-eye' || rawRegion === 'eye'
      ? 'eyes'
      : rawRegion.replace(/-/g, '_');

  return {
    ageGroup: normalizeAgeGroupId(input.ageGroup),
    sex: input.sex === 'female' ? 'female' : 'male',
    view: input.view === 'back' ? 'back' : 'front',
    region: normalizedRegion || 'head',
    layer: input.layer || 'overview',
  };
}

export function buildSelectionKey(sel: AnatomySelection): string {
  return `${sel.ageGroup}:${sel.sex}:${sel.view}:${sel.region}:${sel.layer}`;
}

/** Version-based guard ensuring stale async work never overwrites a newer user selection. */
export function createSelectionRequestGuard() {
  let latestVersion = 0;
  return {
    next(): number {
      latestVersion += 1;
      return latestVersion;
    },
    isCurrent(version: number): boolean {
      return version === latestVersion;
    },
    current(): number {
      return latestVersion;
    },
  };
}

export interface RenderedImageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes the exact rendered content box of an `object-fit: contain` image inside its container
 * so normalized (0–100%) hotspots stay locked to the actual anatomy pixels rather than letterbox space.
 */
export function computeContainedImageRect(
  containerWidth: number,
  containerHeight: number,
  naturalWidth: number,
  naturalHeight: number
): RenderedImageRect {
  if (
    containerWidth <= 0 ||
    containerHeight <= 0 ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return { left: 0, top: 0, width: Math.max(containerWidth, 0), height: Math.max(containerHeight, 0) };
  }
  const containerRatio = containerWidth / containerHeight;
  const imageRatio = naturalWidth / naturalHeight;

  if (imageRatio > containerRatio) {
    // Limited by width (vertical letterbox margins)
    const width = containerWidth;
    const height = width / imageRatio;
    return { left: 0, top: (containerHeight - height) / 2, width, height };
  }
  // Limited by height (horizontal letterbox margins)
  const height = containerHeight;
  const width = height * imageRatio;
  return { left: (containerWidth - width) / 2, top: 0, width, height };
}

export type LayerResolutionStatus = 'exact' | 'shared_reviewed' | 'missing';

export interface StrictLayerAssetResolution {
  status: LayerResolutionStatus;
  asset: AssetAttribution | null;
  scopeNote: string | null;
  reviewStatus: 'educational_ai_generated_unreviewed' | 'shared_reviewed_reference' | 'pending_curation';
}

const SHARED_SKIN_NOTE =
  'Shared human skin cross-section reference (epidermis, dermis, subcutis) — not region-specific histology.';

/**
 * STRICT region × layer image resolver for inline Anatomy Explorer rows.
 * GUARANTEES:
 * - Never returns a full-body layer chart inside a regional row.
 * - Never returns Brain for Eyes or Ears.
 * - Never falls back to an unrelated generic plate or first match.
 * - Explicitly distinguishes `exact`, `shared_reviewed`, and `missing`.
 */
export function resolveStrictRegionLayer(
  regionId: string,
  rowLayer: Exclude<LayerId, 'overview'>,
  sel?: Pick<AnatomySelection, 'ageGroup' | 'sex' | 'view'>
): StrictLayerAssetResolution {
  const ageLabel = sel ? AGE_GROUP_LABELS[sel.ageGroup] : null;
  const sharedAgeNote =
    sel && (sel.ageGroup !== 'young_adult' || sel.sex !== 'male')
      ? ` Note: dedicated ${ageLabel} (${sel.sex}) regional internal plate is pending curation.`
      : '';

  // ── EYES & ORBITS ──────────────────────────────────────────────────────────
  if (regionId === 'eyes') {
    if (rowLayer === 'bones') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.skull_openstax,
        scopeNote: `OpenStax anterior skull reference showing the bony orbit and optic canal.${sharedAgeNote}`,
        reviewStatus: 'shared_reviewed_reference',
      };
    }
    if (rowLayer === 'muscles') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.eye_orbit,
        scopeNote: `Cutaway highlighting extraocular rectus and oblique muscles inside the orbit.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'nerves') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.eye_orbit,
        scopeNote: `Cutaway highlighting the optic nerve (CN II) exiting the posterior globe.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'organs') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.eye_orbit,
        scopeNote: `Eyeball cutaway showing cornea, iris, lens, vitreous body, and retina.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'vessels') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.head_vessels,
        scopeNote: `Head & orbital region vasculature reference (ophthalmic/facial branches).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
  }

  // ── HEAD & CRANIUM ─────────────────────────────────────────────────────────
  if (regionId === 'head') {
    if (rowLayer === 'bones') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.skull_openstax,
        scopeNote: `OpenStax anterior skull reference.${sharedAgeNote}`,
        reviewStatus: 'shared_reviewed_reference',
      };
    }
    if (rowLayer === 'muscles') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.head_muscles_white,
        scopeNote: `Facial, scalp, and masticatory muscle plate.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'nerves') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.head_nerves,
        scopeNote: `Cranial (CN V, CN VII), occipital, and cervical nerves.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'vessels') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.head_vessels,
        scopeNote: `Carotid, facial, temporal arteries and jugular veins.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'organs') {
      return {
        status: 'exact',
        asset: ORGAN_ASSETS.brain.primary,
        scopeNote: `Human brain reference (cerebrum, cerebellum, brainstem).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
  }

  // ── FACE, JAW, MOUTH, EARS, NOSE ───────────────────────────────────────────
  if (regionId === 'face' || regionId === 'jaw' || regionId === 'mouth' || regionId === 'ears' || regionId === 'nose') {
    if (rowLayer === 'bones') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.skull_openstax,
        scopeNote: `Anterior skull showing facial, orbital, nasal, maxillary, and mandibular bones.${sharedAgeNote}`,
        reviewStatus: 'shared_reviewed_reference',
      };
    }
    if (rowLayer === 'muscles') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.head_muscles_white,
        scopeNote: `Facial expression and chewing muscles cutaway.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'nerves') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.head_nerves,
        scopeNote: `Head and facial nerve branches (CN V, CN VII, cervical).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'vessels') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.head_vessels,
        scopeNote: `Head, facial, and neck arterial and venous supply.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'organs' && regionId === 'nose') {
      return {
        status: 'shared_reviewed',
        asset: ORGAN_ASSETS.trachea.primary,
        scopeNote: `Upper airway educational reference.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    return {
      status: 'missing',
      asset: null,
      scopeNote: 'Dedicated visual pending curation for this specific structure and layer.',
      reviewStatus: 'pending_curation',
    };
  }

  // ── NECK ───────────────────────────────────────────────────────────────────
  if (regionId === 'neck') {
    if (rowLayer === 'muscles') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.head_muscles_white,
        scopeNote: `Includes sternocleidomastoid and upper cervical muscles.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'nerves') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.head_nerves,
        scopeNote: `Includes cervical plexus and descending cranial nerve trunks.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'vessels') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.head_vessels,
        scopeNote: `Common carotid arteries and internal/external jugular veins.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'organs') {
      return {
        status: 'exact',
        asset: ORGAN_ASSETS.thyroid.primary,
        scopeNote: `Anterior thyroid gland, larynx, and trachea reference.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'bones') {
      return {
        status: 'shared_reviewed',
        asset: REGION_SPECIAL_ASSETS.axial,
        scopeNote: `Axial skeleton reference including cervical spine (C1–C7).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
  }

  // ── CHEST & RIBS ───────────────────────────────────────────────────────────
  if (regionId === 'chest' || regionId === 'ribs') {
    if (rowLayer === 'bones') {
      return {
        status: 'exact',
        asset: HOME_SERVICE_ASSETS.skeletal,
        scopeNote: `Thoracic cage: sternum, clavicles, ribs, and thoracic spine.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'muscles') {
      return {
        status: 'exact',
        asset: HOME_SERVICE_ASSETS.muscular,
        scopeNote: `Pectoral, deltoid, serratus, and chest wall muscles.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'nerves') {
      return {
        status: 'exact',
        asset: HOME_SERVICE_ASSETS.nervous,
        scopeNote: `Thoracic spinal roots, intercostal nerves, and brachial plexus branches.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'organs') {
      return {
        status: 'exact',
        asset: HOME_SERVICE_ASSETS.organs,
        scopeNote: `Heart, lungs, and trachea inside the thoracic cavity.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'vessels') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.vessels,
        scopeNote: `Major thoracic aorta, pulmonary trunk, and vena cava reference.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
  }

  // ── ABDOMEN ────────────────────────────────────────────────────────────────
  if (regionId === 'abdomen') {
    if (rowLayer === 'organs') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.digestive,
        scopeNote: `Abdominal viscera cutaway (liver, stomach, intestines, pancreas, spleen).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'muscles') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.muscular,
        scopeNote: `Shows upper anterior abdominal wall (rectus abdominis) alongside torso muscles.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    return {
      status: 'missing',
      asset: null,
      scopeNote: `Dedicated abdominal ${rowLayer} cutaway pending curation — generic full-body chart intentionally omitted.`,
      reviewStatus: 'pending_curation',
    };
  }

  // ── BACK & SPINE ───────────────────────────────────────────────────────────
  if (regionId === 'back' || regionId === 'spine') {
    if (rowLayer === 'bones') {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.lumbar_spine,
        scopeNote: `Posterior-lateral lumbar spine, discs, facet joints, and sacrum.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    return {
      status: 'missing',
      asset: null,
      scopeNote: `Dedicated posterior ${rowLayer} plate pending curation — unrelated anterior chart intentionally omitted.`,
      reviewStatus: 'pending_curation',
    };
  }

  // ── SHOULDERS ──────────────────────────────────────────────────────────────
  if (regionId === 'shoulder_right' || regionId === 'shoulder_left') {
    if (rowLayer === 'bones') {
      return {
        status: 'exact',
        asset: regionId === 'shoulder_left' ? REGION_SPECIAL_ASSETS.shoulder_left : REGION_SPECIAL_ASSETS.shoulder_right,
        scopeNote: `${regionId === 'shoulder_left' ? 'Left' : 'Right'} shoulder joint (clavicle, scapula, humeral head, rotator cuff).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'muscles') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.muscular,
        scopeNote: `Deltoid, pectoral, and upper-arm shoulder musculature.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'nerves') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.nervous,
        scopeNote: `Brachial plexus nerve roots supplying the shoulder and arm.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    return {
      status: 'missing',
      asset: null,
      scopeNote: `Dedicated ${regionId === 'shoulder_left' ? 'left' : 'right'} shoulder ${rowLayer} plate pending curation.`,
      reviewStatus: 'pending_curation',
    };
  }

  // ── KNEES ──────────────────────────────────────────────────────────────────
  if (regionId === 'knee_right' || regionId === 'knee_left') {
    if (rowLayer === 'bones') {
      return {
        status: 'exact',
        asset: regionId === 'knee_left' ? REGION_SPECIAL_ASSETS.knee_left : REGION_SPECIAL_ASSETS.knee,
        scopeNote: `${regionId === 'knee_left' ? 'Left' : 'Right'} knee joint (femur, patella, tibia, fibula, menisci, ACL/PCL).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    return {
      status: 'missing',
      asset: null,
      scopeNote: `Dedicated ${regionId === 'knee_left' ? 'left' : 'right'} knee ${rowLayer} cutaway pending curation — full-body chart intentionally omitted.`,
      reviewStatus: 'pending_curation',
    };
  }

  // ── HANDS, WRISTS & FINGERS ────────────────────────────────────────────────
  if (regionId.startsWith('hand_') || regionId.startsWith('finger_') || regionId.startsWith('wrist_')) {
    const isLeft = regionId.includes('left');
    if (rowLayer === 'bones') {
      return {
        status: 'exact',
        asset: isLeft ? REGION_SPECIAL_ASSETS.hand_left : REGION_SPECIAL_ASSETS.hand_bones_white,
        scopeNote: `${isLeft ? 'Left' : 'Right'} hand & wrist bones (radius, ulna, carpals, metacarpals, phalanges).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    return {
      status: 'missing',
      asset: null,
      scopeNote: `Dedicated ${isLeft ? 'left' : 'right'} hand ${rowLayer} plate pending curation — full-body chart intentionally omitted.`,
      reviewStatus: 'pending_curation',
    };
  }

  // ── FEET, ANKLES & TOES (Right Foot & Sole fully white-background!) ────────
  if (regionId.startsWith('foot_') || regionId.startsWith('toe_') || regionId.startsWith('ankle_')) {
    const isLeft = regionId.includes('left');
    if (rowLayer === 'bones') {
      return {
        status: 'exact',
        asset: isLeft ? REGION_SPECIAL_ASSETS.foot_left : REGION_SPECIAL_ASSETS.foot_bones_white,
        scopeNote: `${isLeft ? 'Left' : 'Right'} ankle & foot skeleton (distal tibia/fibula, tarsals, metatarsals, phalanges).${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'muscles' && !isLeft) {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.foot_right_muscles_white,
        scopeNote: `Right foot & sole intrinsic plantar muscles, tendons, and plantar aponeurosis.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'nerves' && !isLeft) {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.foot_right_nerves_white,
        scopeNote: `Right foot & ankle tibial, medial/lateral plantar, sural, and digital nerve branches.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'vessels' && !isLeft) {
      return {
        status: 'exact',
        asset: REGION_SPECIAL_ASSETS.foot_right_vessels_white,
        scopeNote: `Right foot dorsalis pedis, tibial, plantar arteries, and venous arches.${sharedAgeNote}`,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    if (rowLayer === 'skin') {
      return {
        status: 'shared_reviewed',
        asset: HOME_SERVICE_ASSETS.skin,
        scopeNote: SHARED_SKIN_NOTE,
        reviewStatus: 'educational_ai_generated_unreviewed',
      };
    }
    return {
      status: 'missing',
      asset: null,
      scopeNote: `Dedicated ${isLeft ? 'left' : 'right'} foot ${rowLayer} plate pending curation — full-body chart intentionally omitted.`,
      reviewStatus: 'pending_curation',
    };
  }

  // ── ALL OTHER REGIONS (Upper Arm, Elbow, Forearm, Thigh, Lower Leg, Pelvis) ─
  if (rowLayer === 'skin') {
    return {
      status: 'shared_reviewed',
      asset: HOME_SERVICE_ASSETS.skin,
      scopeNote: SHARED_SKIN_NOTE,
      reviewStatus: 'educational_ai_generated_unreviewed',
    };
  }

  // Strictly NO full-body chart reuse inside regional rows
  return {
    status: 'missing',
    asset: null,
    scopeNote: `Region-specific ${rowLayer} plate pending curation — unrelated or full-body charts are intentionally omitted.`,
    reviewStatus: 'pending_curation',
  };
}
