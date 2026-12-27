import type { LayerId } from './types';

export interface ModelMeshInfo {
  key: string;
  label: string;
  system: 'skin' | 'skeleton' | 'muscles' | 'organs' | 'vessels' | 'nerves' | 'joints';
  regionId: string;
  organId?: string;
}

export const BODY_PARTS_3D_ATTRIBUTION = {
  title: 'BodyParts3D 4.0 Adult Male Segmented 3D Model',
  credit:
    'Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0). Modified by open-anatomy-3d (CC BY 4.0).',
  license: 'CC BY 4.0',
  sourceUrl: 'https://github.com/MervinR07/open-anatomy-3d',
  upstreamUrl: 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/',
  meshCount: 128,
};

/**
 * Exact mapping from BodyParts3D segmented GLB mesh names to AnatoScan AI
 * regions and interactive organ cutaway pages.
 */
const MESH_TO_REGION: Record<string, { regionId: string; organId?: string }> = {
  // Skin
  skin: { regionId: 'chest' },

  // Skeleton (28 meshes)
  skull: { regionId: 'head' },
  mandible: { regionId: 'jaw' },
  teeth: { regionId: 'mouth' },
  spine_cervical: { regionId: 'neck' },
  spine_thoracic: { regionId: 'spine' },
  spine_lumbar: { regionId: 'spine' },
  clavicle_l: { regionId: 'shoulder_left' },
  clavicle_r: { regionId: 'shoulder_right' },
  scapula_l: { regionId: 'back' },
  scapula_r: { regionId: 'back' },
  sternum: { regionId: 'chest' },
  ribs_l: { regionId: 'ribs' },
  ribs_r: { regionId: 'ribs' },
  pelvis: { regionId: 'pelvis_right' },
  humerus_l: { regionId: 'upper_arm_left' },
  humerus_r: { regionId: 'upper_arm_right' },
  forearm_l: { regionId: 'forearm_left' },
  forearm_r: { regionId: 'forearm_right' },
  hand_l: { regionId: 'hand_left' },
  hand_r: { regionId: 'hand_right' },
  femur_l: { regionId: 'thigh_left' },
  femur_r: { regionId: 'thigh_right' },
  patella_l: { regionId: 'knee_left' },
  patella_r: { regionId: 'knee_right' },
  lower_leg_l: { regionId: 'lower_leg_left' },
  lower_leg_r: { regionId: 'lower_leg_right' },
  foot_l: { regionId: 'foot_left' },
  foot_r: { regionId: 'foot_right' },

  // Muscles (41 meshes)
  neck_muscles_l: { regionId: 'neck' },
  neck_muscles_r: { regionId: 'neck' },
  trapezius_l: { regionId: 'back' },
  trapezius_r: { regionId: 'back' },
  chest_muscles_l: { regionId: 'chest' },
  chest_muscles_r: { regionId: 'chest' },
  intercostals_l: { regionId: 'ribs' },
  intercostals_r: { regionId: 'ribs' },
  diaphragm: { regionId: 'chest' },
  abdominal_muscles: { regionId: 'abdomen' },
  back_muscles_l: { regionId: 'back' },
  back_muscles_r: { regionId: 'back' },
  pelvic_floor: { regionId: 'pelvis_right' },
  deltoid_l: { regionId: 'shoulder_left' },
  deltoid_r: { regionId: 'shoulder_right' },
  rotator_cuff_l: { regionId: 'shoulder_left' },
  rotator_cuff_r: { regionId: 'shoulder_right' },
  shoulder_muscles_l: { regionId: 'shoulder_left' },
  shoulder_muscles_r: { regionId: 'shoulder_right' },
  upper_arm_muscles_l: { regionId: 'upper_arm_left' },
  upper_arm_muscles_r: { regionId: 'upper_arm_right' },
  forearm_muscles_l: { regionId: 'forearm_left' },
  forearm_muscles_r: { regionId: 'forearm_right' },
  hand_muscles_l: { regionId: 'hand_left' },
  hand_muscles_r: { regionId: 'hand_right' },
  gluteal_l: { regionId: 'pelvis_left' },
  gluteal_r: { regionId: 'pelvis_right' },
  iliopsoas_l: { regionId: 'pelvis_left' },
  iliopsoas_r: { regionId: 'pelvis_right' },
  quadriceps_l: { regionId: 'thigh_left' },
  quadriceps_r: { regionId: 'thigh_right' },
  hamstrings_l: { regionId: 'thigh_left' },
  hamstrings_r: { regionId: 'thigh_right' },
  adductors_l: { regionId: 'thigh_left' },
  adductors_r: { regionId: 'thigh_right' },
  calf_l: { regionId: 'lower_leg_left' },
  calf_r: { regionId: 'lower_leg_right' },
  shin_muscles_l: { regionId: 'lower_leg_left' },
  shin_muscles_r: { regionId: 'lower_leg_right' },
  foot_muscles_l: { regionId: 'foot_left' },
  foot_muscles_r: { regionId: 'foot_right' },

  // Nerves (CNS in GLB)
  cranial_nerves: { regionId: 'head', organId: 'brain' },
  spinal_cord: { regionId: 'spine' },

  // Organs
  brain: { regionId: 'head', organId: 'brain' },
  brainstem: { regionId: 'head', organId: 'brain' },
  cerebellum: { regionId: 'head', organId: 'brain' },
  pituitary: { regionId: 'head', organId: 'brain' },
  eye_l: { regionId: 'eyes', organId: 'brain' },
  eye_r: { regionId: 'eyes', organId: 'brain' },
  salivary_glands: { regionId: 'jaw' },
  tongue: { regionId: 'mouth' },
  pharynx: { regionId: 'neck', organId: 'larynx' },
  larynx: { regionId: 'neck', organId: 'larynx' },
  trachea: { regionId: 'neck', organId: 'trachea' },
  bronchi: { regionId: 'chest', organId: 'lungs' },
  lung_l: { regionId: 'chest', organId: 'lungs' },
  lung_r: { regionId: 'chest', organId: 'lungs' },
  heart: { regionId: 'chest', organId: 'heart' },
  thymus: { regionId: 'chest' },
  esophagus: { regionId: 'chest' },
  liver: { regionId: 'abdomen', organId: 'liver' },
  gallbladder: { regionId: 'abdomen', organId: 'liver' },
  stomach: { regionId: 'abdomen', organId: 'stomach' },
  spleen: { regionId: 'abdomen', organId: 'spleen' },
  pancreas: { regionId: 'abdomen', organId: 'pancreas' },
  kidney_l: { regionId: 'back', organId: 'kidneys' },
  kidney_r: { regionId: 'back', organId: 'kidneys' },
  adrenal_l: { regionId: 'back', organId: 'kidneys' },
  adrenal_r: { regionId: 'back', organId: 'kidneys' },
  ureter_l: { regionId: 'abdomen', organId: 'kidneys' },
  ureter_r: { regionId: 'abdomen', organId: 'kidneys' },
  small_intestine: { regionId: 'abdomen', organId: 'small_intestine' },
  colon: { regionId: 'abdomen', organId: 'large_intestine' },
  appendix: { regionId: 'abdomen', organId: 'large_intestine' },
  bladder: { regionId: 'pelvis_right', organId: 'bladder' },
  prostate: { regionId: 'pelvis_right', organId: 'bladder' },
  reproductive: { regionId: 'pelvis_right' },

  // Vessels (22 meshes)
  aorta: { regionId: 'chest', organId: 'heart' },
  coronary_arteries: { regionId: 'chest', organId: 'heart' },
  pulmonary_vessels: { regionId: 'chest', organId: 'lungs' },
  vena_cava_superior: { regionId: 'chest', organId: 'heart' },
  vena_cava_inferior: { regionId: 'abdomen' },
  carotid_l: { regionId: 'neck' },
  carotid_r: { regionId: 'neck' },
  arteries_head: { regionId: 'head' },
  arteries_thorax: { regionId: 'chest' },
  veins_thorax: { regionId: 'chest' },
  arteries_abdomen: { regionId: 'abdomen' },
  veins_abdomen: { regionId: 'abdomen' },
  arteries_pelvis: { regionId: 'pelvis_right' },
  veins_pelvis: { regionId: 'pelvis_right' },
  arteries_arm_l: { regionId: 'upper_arm_left' },
  veins_arm_l: { regionId: 'forearm_left' },
  arteries_arm_r: { regionId: 'upper_arm_right' },
  veins_arm_r: { regionId: 'forearm_right' },
  arteries_leg_l: { regionId: 'thigh_left' },
  veins_leg_l: { regionId: 'lower_leg_left' },
  arteries_leg_r: { regionId: 'thigh_right' },
  veins_leg_r: { regionId: 'lower_leg_right' },

  // Joint anchors from catalog
  shoulder_l: { regionId: 'shoulder_left' },
  shoulder_r: { regionId: 'shoulder_right' },
  elbow_l: { regionId: 'elbow_left' },
  elbow_r: { regionId: 'elbow_right' },
  wrist_l: { regionId: 'wrist_left' },
  wrist_r: { regionId: 'wrist_right' },
  hip_l: { regionId: 'pelvis_left' },
  hip_r: { regionId: 'pelvis_right' },
  knee_l: { regionId: 'knee_left' },
  knee_r: { regionId: 'knee_right' },
  ankle_l: { regionId: 'ankle_left' },
  ankle_r: { regionId: 'ankle_right' },
};

export function resolveMeshMapping(meshKey: string): { regionId: string; organId?: string } {
  return MESH_TO_REGION[meshKey] ?? { regionId: 'chest' };
}

export function formatMeshFallbackLabel(meshKey: string): string {
  return meshKey
    .replace(/_l$/, ' (Left)')
    .replace(/_r$/, ' (Right)')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function layerToCatalogSystem(layer: LayerId): string {
  switch (layer) {
    case 'bones':
      return 'skeleton';
    case 'muscles':
      return 'muscles';
    case 'nerves':
      return 'nerves';
    case 'skin':
      return 'skin';
    case 'organs':
      return 'organs';
    case 'vessels':
      return 'vessels';
    default:
      return 'overview';
  }
}
