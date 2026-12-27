import type { SamplePreset } from './types';
import { EMPTY_RED_FLAGS } from './rules';

export const SAMPLE_KNEE_PHOTO_URL = '/src/assets/images/sample_knee_scrape_1797673791305.jpg';

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'sample_surface_scrape',
    label: 'Mild surface scrape',
    shortDesc: 'Simulated right knee photo with small visible surface mark',
    imageUrl: SAMPLE_KNEE_PHOTO_URL,
    marker: { x: 48, y: 55 },
    sampleNote: 'Simulated sample — not a real patient scan or diagnosis.',
    symptoms: {
      bodyRegionId: 'knee_right',
      laterality: 'right',
      viewSide: 'front',
      focusTissue: 'skin',
      visibleSurfaceChange: true,
      painFeelsDeeper: false,
      movementRelatedPain: false,
      recentInjury: false,
      swellingOrBruising: false,
      tinglingOrNumbness: false,
      feverSpreadingRednessOrPus: false,
      unableToUseOrWeightBear: false,
      severity: 'mild',
      onset: 'Today',
      isWorsening: false,
      redFlags: { ...EMPTY_RED_FLAGS },
    },
  },
  {
    id: 'sample_deep_injury',
    label: 'Deeper pain after injury',
    shortDesc: 'Simulated twist/impact scenario with severe knee pain',
    fallbackArt: 'deep_injury_knee',
    marker: { x: 51, y: 54 },
    sampleNote: 'Simulated injury scenario — no X-ray or proven fracture.',
    symptoms: {
      bodyRegionId: 'knee_right',
      laterality: 'right',
      viewSide: 'front',
      focusTissue: 'bone',
      visibleSurfaceChange: false,
      painFeelsDeeper: true,
      movementRelatedPain: true,
      recentInjury: true,
      swellingOrBruising: true,
      tinglingOrNumbness: false,
      feverSpreadingRednessOrPus: false,
      unableToUseOrWeightBear: true,
      severity: 'severe',
      onset: 'Just after twisting fall',
      isWorsening: true,
      redFlags: { ...EMPTY_RED_FLAGS },
    },
  },
];
