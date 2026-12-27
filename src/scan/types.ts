import type { Laterality, ViewSide } from '../anatomy/types';

export type SeverityChoice = '' | 'none' | 'mild' | 'moderate' | 'severe' | 'not_sure';
export type ReferenceTissue = 'skin' | 'muscle_joint' | 'bone' | 'nerves';

export interface MarkerPoint {
  x: number; // percent 0-100
  y: number; // percent 0-100
}

export interface RedFlagFlags {
  chestPressureOrBreathing: boolean;
  strokeLikeSymptoms: boolean;
  lossOfConsciousness: boolean;
  uncontrolledBleeding: boolean;
  exposedBoneOrDeformity: boolean;
  coldLimbOrNewNumbnessAfterInjury: boolean;
}

export interface SymptomInput {
  bodyRegionId: string;
  laterality: Laterality;
  viewSide: ViewSide;
  focusTissue: ReferenceTissue;
  visibleSurfaceChange: boolean | null;
  painFeelsDeeper: boolean | null;
  movementRelatedPain: boolean | null;
  recentInjury: boolean | null;
  swellingOrBruising: boolean | null;
  tinglingOrNumbness: boolean | null;
  feverSpreadingRednessOrPus: boolean | null;
  unableToUseOrWeightBear: boolean | null;
  severity: SeverityChoice;
  onset: string;
  isWorsening: boolean | null;
  redFlags: RedFlagFlags;
}

export type TriageLevel =
  | 'emergency'
  | 'prompt_assessment'
  | 'surface_monitor'
  | 'incomplete';

export interface GuidanceResult {
  level: TriageLevel;
  headline: string;
  tissueLabel: string;
  tissueExplanation: string;
  careActionTitle: string;
  careDetails: string[];
  limitations: string[];
  emergencyReminder: string;
  sourceIds: string[];
  isComplete: boolean;
}

export interface SamplePreset {
  id: string;
  label: string;
  shortDesc: string;
  imageUrl?: string;
  fallbackArt?: 'deep_injury_knee';
  marker: MarkerPoint;
  symptoms: SymptomInput;
  sampleNote: string;
}

export interface ExternalObservationResult {
  mode: 'gemini' | 'unavailable';
  summary: string;
  visibleFeatures: string[];
  uncertaintyNote: string;
  requiresConfirmation: boolean;
  error?: string;
}
