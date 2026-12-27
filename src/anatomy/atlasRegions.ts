import type { ViewSide } from './types';

export type AtlasAgeSlug =
  | 'early-childhood'
  | 'childhood'
  | 'teenager'
  | 'young-adult'
  | 'middle-adult'
  | 'older-adult'
  | 'advanced-older-adult';

export type AtlasProportionGroup = 'early_childhood' | 'childhood' | 'adult';

export interface ContourPolygonRegion {
  id: string;
  label: string;
  anatomicalSide: 'right' | 'left' | 'midline';
  /** Normalized SVG polygon points in 0..100 image pixel space (no circles or ellipses). */
  points: string;
  /** Optional mapped BODY_REGIONS id for detailed structure lookup */
  bodyRegionId: string;
  /** Optional plain-language fallback summary for finer contours not split in legacy BODY_REGIONS */
  note?: string;
}

/**
 * Calibrated transparent anatomical SVG polygon contours for FRONT view.
 * Anatomical convention preserved strictly:
 *   Subject's RIGHT side = viewer's LEFT (x < 50)
 *   Subject's LEFT side  = viewer's RIGHT (x > 50)
 */
const ADULT_FRONT_CONTOURS: ContourPolygonRegion[] = [
  { id: 'head', label: 'Head', anatomicalSide: 'midline', bodyRegionId: 'head', points: '44,4 56,4 58,9 57,16 54,19 46,19 43,16 42,9' },
  { id: 'forehead', label: 'Forehead', anatomicalSide: 'midline', bodyRegionId: 'head', points: '44.5,5.5 55.5,5.5 56,9 44,9', note: 'Frontal bone and frontalis muscle region.' },
  { id: 'eye_right', label: 'Right Eye', anatomicalSide: 'right', bodyRegionId: 'eyes', points: '45,9.4 49.4,9.4 49.4,11.6 45,11.6', note: 'Subject’s right eye and bony orbit (viewer’s left).' },
  { id: 'eye_left', label: 'Left Eye', anatomicalSide: 'left', bodyRegionId: 'eyes', points: '50.6,9.4 55,9.4 55,11.6 50.6,11.6', note: 'Subject’s left eye and bony orbit (viewer’s right).' },
  { id: 'ear_right', label: 'Right Ear', anatomicalSide: 'right', bodyRegionId: 'ears', points: '41.4,9.8 43.4,9.8 43.4,13.6 41.4,13.6', note: 'Subject’s right external ear (viewer’s left).' },
  { id: 'ear_left', label: 'Left Ear', anatomicalSide: 'left', bodyRegionId: 'ears', points: '56.6,9.8 58.6,9.8 58.6,13.6 56.6,13.6', note: 'Subject’s left external ear (viewer’s right).' },
  { id: 'nose', label: 'Nose', anatomicalSide: 'midline', bodyRegionId: 'nose', points: '48.8,10.5 51.2,10.5 51.8,13.8 48.2,13.8' },
  { id: 'mouth', label: 'Mouth', anatomicalSide: 'midline', bodyRegionId: 'mouth', points: '47.5,14.2 52.5,14.2 52.2,16.2 47.8,16.2' },
  { id: 'face', label: 'Face', anatomicalSide: 'midline', bodyRegionId: 'face', points: '44,9 56,9 55.5,16.5 44.5,16.5', note: 'Anterior facial region spanning cheeks, zygomatic bones, nose, and lips.' },
  { id: 'jaw', label: 'Jaw (Mandible)', anatomicalSide: 'midline', bodyRegionId: 'jaw', points: '44.5,15.8 55.5,15.8 53.5,18.8 46.5,18.8', note: 'Lower jaw (mandible), chin, and temporomandibular joint (TMJ) zone.' },
  { id: 'brain', label: 'Brain (Inside Cranium)', anatomicalSide: 'midline', bodyRegionId: 'head', points: '44.8,4.6 55.2,4.6 56.4,8.6 43.6,8.6', note: 'Soft neural organ enclosed within the skull vault (the brain itself contains zero bones).' },
  { id: 'neck', label: 'Neck', anatomicalSide: 'midline', bodyRegionId: 'neck', points: '45.5,18.5 54.5,18.5 55.2,23 44.8,23' },
  { id: 'shoulder_right', label: 'Right Shoulder', anatomicalSide: 'right', bodyRegionId: 'shoulder_right', points: '35,21.5 44,21.5 42,27.5 34.5,27' },
  { id: 'shoulder_left', label: 'Left Shoulder', anatomicalSide: 'left', bodyRegionId: 'shoulder_left', points: '56,21.5 65,21.5 65.5,27 58,27.5' },
  { id: 'chest', label: 'Chest', anatomicalSide: 'midline', bodyRegionId: 'chest', points: '41.5,22.8 58.5,22.8 58,35.5 42,35.5' },
  { id: 'heart_region', label: 'Heart Region', anatomicalSide: 'left', bodyRegionId: 'chest', points: '48.2,26.8 54.6,26.8 54.2,32.2 48.2,32.2', note: 'Mediastinal cardiac region positioned slightly toward the subject’s left (viewer’s right).' },
  { id: 'lung_right', label: 'Right Lung Region', anatomicalSide: 'right', bodyRegionId: 'chest', points: '42.4,24.2 48.6,24.2 48.6,33.2 42.8,33.2', note: 'Subject’s right lung (3 lobes; viewer’s left in front view).' },
  { id: 'lung_left', label: 'Left Lung Region', anatomicalSide: 'left', bodyRegionId: 'chest', points: '51.4,24.2 57.6,24.2 57.2,33.2 51.4,33.2', note: 'Subject’s left lung (2 lobes with cardiac notch; viewer’s right in front view).' },
  { id: 'upper_arm_right', label: 'Right Upper Arm', anatomicalSide: 'right', bodyRegionId: 'upper_arm_right', points: '34,27 40.5,27.5 38.5,38 32,37.5' },
  { id: 'upper_arm_left', label: 'Left Upper Arm', anatomicalSide: 'left', bodyRegionId: 'upper_arm_left', points: '59.5,27.5 66,27 68,37.5 61.5,38' },
  { id: 'elbow_right', label: 'Right Elbow', anatomicalSide: 'right', bodyRegionId: 'elbow_right', points: '31.5,37.5 38,38 37,42.5 30.5,42' },
  { id: 'elbow_left', label: 'Left Elbow', anatomicalSide: 'left', bodyRegionId: 'elbow_left', points: '62,38 68.5,37.5 69.5,42 63,42.5' },
  { id: 'abdomen', label: 'Abdomen', anatomicalSide: 'midline', bodyRegionId: 'abdomen', points: '42,35.5 58,35.5 57.5,46.5 42.5,46.5' },
  { id: 'forearm_right', label: 'Right Forearm', anatomicalSide: 'right', bodyRegionId: 'forearm_right', points: '30,42 36.5,42.5 34.5,50 28.5,49.5' },
  { id: 'forearm_left', label: 'Left Forearm', anatomicalSide: 'left', bodyRegionId: 'forearm_left', points: '63.5,42.5 70,42 71.5,49.5 65.5,50' },
  { id: 'wrist_right', label: 'Right Wrist', anatomicalSide: 'right', bodyRegionId: 'wrist_right', points: '28,49.5 34,50 33.5,52.5 27.5,52' },
  { id: 'wrist_left', label: 'Left Wrist', anatomicalSide: 'left', bodyRegionId: 'wrist_left', points: '66,50 72,49.5 72.5,52 66.5,52.5' },
  { id: 'hand_right', label: 'Right Palm & Hand', anatomicalSide: 'right', bodyRegionId: 'hand_right', points: '26.5,52 33.5,52.5 32.5,57.5 25.5,57' },
  { id: 'hand_left', label: 'Left Palm & Hand', anatomicalSide: 'left', bodyRegionId: 'hand_left', points: '66.5,52.5 73.5,52 74.5,57 67.5,57.5' },
  { id: 'fingers_right', label: 'Right Fingers', anatomicalSide: 'right', bodyRegionId: 'hand_right', points: '25,57 32.5,57.5 31.8,61.5 24.5,61', note: 'Proximal, middle, and distal phalanges of the right hand.' },
  { id: 'fingers_left', label: 'Left Fingers', anatomicalSide: 'left', bodyRegionId: 'hand_left', points: '67.5,57.5 75,57 75.5,61 68.2,61.5', note: 'Proximal, middle, and distal phalanges of the left hand.' },
  { id: 'pelvis_right', label: 'Right Hip & Pelvis', anatomicalSide: 'right', bodyRegionId: 'pelvis_right', points: '40,46.5 50,46.5 50,55.5 39.5,55.5' },
  { id: 'pelvis_left', label: 'Left Hip & Pelvis', anatomicalSide: 'left', bodyRegionId: 'pelvis_left', points: '50,46.5 60,46.5 60.5,55.5 50,55.5' },
  { id: 'thigh_right', label: 'Right Thigh', anatomicalSide: 'right', bodyRegionId: 'thigh_right', points: '39.5,55.5 49.4,55.5 48.2,69 40.5,69' },
  { id: 'thigh_left', label: 'Left Thigh', anatomicalSide: 'left', bodyRegionId: 'thigh_left', points: '50.6,55.5 60.5,55.5 59.5,69 51.8,69' },
  { id: 'knee_right', label: 'Right Knee', anatomicalSide: 'right', bodyRegionId: 'knee_right', points: '40.5,69 48.2,69 48,74.5 40.8,74.5' },
  { id: 'knee_left', label: 'Left Knee', anatomicalSide: 'left', bodyRegionId: 'knee_left', points: '51.8,69 59.5,69 59.2,74.5 52,74.5' },
  { id: 'shin_right', label: 'Right Shin (Lower Leg)', anatomicalSide: 'right', bodyRegionId: 'lower_leg_right', points: '40.8,74.5 47.8,74.5 46.8,88 41.2,88' },
  { id: 'shin_left', label: 'Left Shin (Lower Leg)', anatomicalSide: 'left', bodyRegionId: 'lower_leg_left', points: '52.2,74.5 59.2,74.5 58.8,88 53.2,88' },
  { id: 'ankle_right', label: 'Right Ankle', anatomicalSide: 'right', bodyRegionId: 'ankle_right', points: '41.2,88 46.8,88 47,91.8 41,91.8' },
  { id: 'ankle_left', label: 'Left Ankle', anatomicalSide: 'left', bodyRegionId: 'ankle_left', points: '53.2,88 58.8,88 59,91.8 53,91.8' },
  { id: 'foot_right', label: 'Right Foot', anatomicalSide: 'right', bodyRegionId: 'foot_right', points: '38.5,91.8 47,91.8 46.5,95.5 38,95.5' },
  { id: 'foot_left', label: 'Left Foot', anatomicalSide: 'left', bodyRegionId: 'foot_left', points: '53,91.8 61.5,91.8 62,95.5 53.5,95.5' },
  { id: 'toes_right', label: 'Right Toes', anatomicalSide: 'right', bodyRegionId: 'foot_right', points: '37.8,95.5 46.5,95.5 46.2,98 37.5,98', note: 'Phalanges and interphalangeal joints of the right toes.' },
  { id: 'toes_left', label: 'Left Toes', anatomicalSide: 'left', bodyRegionId: 'foot_left', points: '53.5,95.5 62.2,95.5 62.5,98 53.8,98', note: 'Phalanges and interphalangeal joints of the left toes.' },
];

/**
 * Calibrated transparent anatomical SVG polygon contours for BACK view.
 * Anatomical convention preserved strictly:
 *   Subject's LEFT side  = viewer's LEFT (x < 50)
 *   Subject's RIGHT side = viewer's RIGHT (x > 50)
 */
const ADULT_BACK_CONTOURS: ContourPolygonRegion[] = [
  { id: 'head_back', label: 'Back of Head (Occiput)', anatomicalSide: 'midline', bodyRegionId: 'head', points: '44,4 56,4 58,9 57,16 54,19 46,19 43,16 42,9' },
  { id: 'ear_left', label: 'Left Ear', anatomicalSide: 'left', bodyRegionId: 'ears', points: '41.4,9.8 43.4,9.8 43.4,13.6 41.4,13.6', note: 'Subject’s left external ear (viewer’s left in back view).' },
  { id: 'ear_right', label: 'Right Ear', anatomicalSide: 'right', bodyRegionId: 'ears', points: '56.6,9.8 58.6,9.8 58.6,13.6 56.6,13.6', note: 'Subject’s right external ear (viewer’s right in back view).' },
  { id: 'neck_back', label: 'Back of Neck', anatomicalSide: 'midline', bodyRegionId: 'neck', points: '45.5,18.5 54.5,18.5 55.2,23 44.8,23' },
  { id: 'shoulder_left', label: 'Left Shoulder', anatomicalSide: 'left', bodyRegionId: 'shoulder_left', points: '35,21.5 42.5,21.5 41.5,27.5 34.5,27' },
  { id: 'shoulder_right', label: 'Right Shoulder', anatomicalSide: 'right', bodyRegionId: 'shoulder_right', points: '57.5,21.5 65,21.5 65.5,27 58.5,27.5' },
  { id: 'scapula_left', label: 'Left Scapula (Shoulder Blade)', anatomicalSide: 'left', bodyRegionId: 'back', points: '40.5,23.5 47.8,23.5 47.8,32.5 41.2,32.5', note: 'Subject’s left shoulder blade (viewer’s left in back view).' },
  { id: 'scapula_right', label: 'Right Scapula (Shoulder Blade)', anatomicalSide: 'right', bodyRegionId: 'back', points: '52.2,23.5 59.5,23.5 58.8,32.5 52.2,32.5', note: 'Subject’s right shoulder blade (viewer’s right in back view).' },
  { id: 'upper_back', label: 'Upper Back', anatomicalSide: 'midline', bodyRegionId: 'back', points: '41.5,23.5 58.5,23.5 58,32.5 42,32.5' },
  { id: 'middle_back', label: 'Middle Back (Thoracic)', anatomicalSide: 'midline', bodyRegionId: 'back', points: '41.8,32.5 58.2,32.5 57.5,39.5 42.5,39.5', note: 'Thoracic region overlapping lower ribs, erector spinae, and kidney costovertebral angle.' },
  { id: 'lower_back', label: 'Lower Back (Lumbar)', anatomicalSide: 'midline', bodyRegionId: 'back', points: '42.5,39.5 57.5,39.5 57,46.5 43,46.5' },
  { id: 'spine', label: 'Spine (Vertebral Column)', anatomicalSide: 'midline', bodyRegionId: 'spine', points: '47.8,20 52.2,20 52.2,48 47.8,48' },
  { id: 'triceps_left', label: 'Left Triceps (Posterior Arm)', anatomicalSide: 'left', bodyRegionId: 'upper_arm_left', points: '34,27 40.5,27.5 38.5,38 32,37.5', note: 'Posterior left upper arm housing the triceps brachii.' },
  { id: 'triceps_right', label: 'Right Triceps (Posterior Arm)', anatomicalSide: 'right', bodyRegionId: 'upper_arm_right', points: '59.5,27.5 66,27 68,37.5 61.5,38', note: 'Posterior right upper arm housing the triceps brachii.' },
  { id: 'elbow_left', label: 'Left Elbow', anatomicalSide: 'left', bodyRegionId: 'elbow_left', points: '31.5,37.5 38,38 37,42.5 30.5,42' },
  { id: 'elbow_right', label: 'Right Elbow', anatomicalSide: 'right', bodyRegionId: 'elbow_right', points: '62,38 68.5,37.5 69.5,42 63,42.5' },
  { id: 'forearm_left', label: 'Left Posterior Forearm', anatomicalSide: 'left', bodyRegionId: 'forearm_left', points: '30,42 36.5,42.5 34.5,50 28.5,49.5' },
  { id: 'forearm_right', label: 'Right Posterior Forearm', anatomicalSide: 'right', bodyRegionId: 'forearm_right', points: '63.5,42.5 70,42 71.5,49.5 65.5,50' },
  { id: 'wrist_left', label: 'Left Wrist', anatomicalSide: 'left', bodyRegionId: 'wrist_left', points: '28,49.5 34,50 33.5,52.5 27.5,52' },
  { id: 'wrist_right', label: 'Right Wrist', anatomicalSide: 'right', bodyRegionId: 'wrist_right', points: '66,50 72,49.5 72.5,52 66.5,52.5' },
  { id: 'hand_back_left', label: 'Left Back of Hand', anatomicalSide: 'left', bodyRegionId: 'hand_left', points: '26.5,52 33.5,52.5 32.5,57.5 25.5,57' },
  { id: 'hand_back_right', label: 'Right Back of Hand', anatomicalSide: 'right', bodyRegionId: 'hand_right', points: '66.5,52.5 73.5,52 74.5,57 67.5,57.5' },
  { id: 'fingers_left', label: 'Left Fingers', anatomicalSide: 'left', bodyRegionId: 'hand_left', points: '25,57 32.5,57.5 31.8,61.5 24.5,61' },
  { id: 'fingers_right', label: 'Right Fingers', anatomicalSide: 'right', bodyRegionId: 'hand_right', points: '67.5,57.5 75,57 75.5,61 68.2,61.5' },
  { id: 'buttock_left', label: 'Left Gluteal Region (Hip & Buttock)', anatomicalSide: 'left', bodyRegionId: 'pelvis_left', points: '40,46.5 50,46.5 50,55.5 39.5,55.5' },
  { id: 'buttock_right', label: 'Right Gluteal Region (Hip & Buttock)', anatomicalSide: 'right', bodyRegionId: 'pelvis_right', points: '50,46.5 60,46.5 60.5,55.5 50,55.5' },
  { id: 'thigh_back_left', label: 'Left Hamstrings (Posterior Thigh)', anatomicalSide: 'left', bodyRegionId: 'thigh_left', points: '39.5,55.5 49.4,55.5 48.2,69 40.5,69' },
  { id: 'thigh_back_right', label: 'Right Hamstrings (Posterior Thigh)', anatomicalSide: 'right', bodyRegionId: 'thigh_right', points: '50.6,55.5 60.5,55.5 59.5,69 51.8,69' },
  { id: 'knee_back_left', label: 'Left Back of Knee', anatomicalSide: 'left', bodyRegionId: 'knee_left', points: '40.5,69 48.2,69 48,74.5 40.8,74.5' },
  { id: 'knee_back_right', label: 'Right Back of Knee', anatomicalSide: 'right', bodyRegionId: 'knee_right', points: '51.8,69 59.5,69 59.2,74.5 52,74.5' },
  { id: 'calf_left', label: 'Left Calf', anatomicalSide: 'left', bodyRegionId: 'lower_leg_left', points: '40.8,74.5 47.8,74.5 46.8,86 41.2,86' },
  { id: 'calf_right', label: 'Right Calf', anatomicalSide: 'right', bodyRegionId: 'lower_leg_right', points: '52.2,74.5 59.2,74.5 58.8,86 53.2,86' },
  { id: 'achilles_left', label: 'Left Achilles Tendon & Ankle', anatomicalSide: 'left', bodyRegionId: 'ankle_left', points: '41.2,86 46.8,86 47,91.8 41,91.8', note: 'Calcaneal (Achilles) tendon inserting onto the left heel bone.' },
  { id: 'achilles_right', label: 'Right Achilles Tendon & Ankle', anatomicalSide: 'right', bodyRegionId: 'ankle_right', points: '53.2,86 58.8,86 59,91.8 53,91.8', note: 'Calcaneal (Achilles) tendon inserting onto the right heel bone.' },
  { id: 'heel_left', label: 'Left Heel', anatomicalSide: 'left', bodyRegionId: 'foot_left', points: '39.5,91.8 47,91.8 46.5,95.2 39,95.2' },
  { id: 'heel_right', label: 'Right Heel', anatomicalSide: 'right', bodyRegionId: 'foot_right', points: '53,91.8 60.5,91.8 61,95.2 53.5,95.2' },
  { id: 'sole_left', label: 'Left Sole of Foot (Plantar)', anatomicalSide: 'left', bodyRegionId: 'foot_left', points: '38.2,95.2 46.8,95.2 46.4,98.2 37.8,98.2', note: 'Thick glabrous plantar skin (5 epidermal layers including stratum lucidum).' },
  { id: 'sole_right', label: 'Right Sole of Foot (Plantar)', anatomicalSide: 'right', bodyRegionId: 'foot_right', points: '53.2,95.2 61.8,95.2 62.2,98.2 53.6,98.2', note: 'Thick glabrous plantar skin (5 epidermal layers including stratum lucidum).' },
];

function scaleVerticalBand(points: string, yTransform: (y: number) => number): string {
  return points
    .split(/\s+/)
    .map((pair) => {
      const [xs, ys] = pair.split(',');
      const x = Number(xs);
      const y = Number(ys);
      return `${x.toFixed(1)},${Math.max(1, Math.min(99, yTransform(y))).toFixed(1)}`;
    })
    .join(' ');
}

function buildPediatricContours(
  base: ContourPolygonRegion[],
  group: 'early_childhood' | 'childhood'
): ContourPolygonRegion[] {
  // Pediatric proportions: proportionally larger head, compact torso, shorter legs
  const yMap =
    group === 'early_childhood'
      ? (y: number) => (y <= 19 ? y * 1.18 : y <= 55 ? 22.4 + (y - 19) * 0.96 : 57 + (y - 55) * 0.93)
      : (y: number) => (y <= 19 ? y * 1.09 : y <= 55 ? 20.7 + (y - 19) * 0.98 : 56 + (y - 55) * 0.95);
  return base.map((r) => ({ ...r, points: scaleVerticalBand(r.points, yMap) }));
}

export function getContoursForAtlasProfile(
  proportion: AtlasProportionGroup,
  view: ViewSide
): ContourPolygonRegion[] {
  const base = view === 'back' ? ADULT_BACK_CONTOURS : ADULT_FRONT_CONTOURS;
  if (proportion === 'adult') return base;
  return buildPediatricContours(base, proportion);
}
