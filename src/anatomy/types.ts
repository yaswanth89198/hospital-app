export type LayerId =
  | 'overview'
  | 'bones'
  | 'muscles'
  | 'nerves'
  | 'skin'
  | 'organs'
  | 'vessels';

export type BodySystemId =
  | 'skeletal'
  | 'muscular'
  | 'nervous'
  | 'integumentary'
  | 'cardiovascular'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'endocrine'
  | 'lymphatic'
  | 'reproductive';

export type Laterality = 'left' | 'right' | 'midline' | 'bilateral';
export type ViewSide = 'front' | 'back';

export interface SourceRef {
  id: string;
  title: string;
  organization: string;
  url: string;
  category: 'anatomy' | 'guidance' | 'emergency';
  reviewNote: string;
}

export interface StructureEntry {
  id: string;
  name: string;
  latinName?: string;
  synonyms: string[];
  regionId: string;
  laterality: Laterality;
  layer: LayerId;
  system: BodySystemId;
  parentId?: string;
  childrenIds?: string[];
  summary: string;
  functionText: string;
  innervation?: string;
  bloodSupply?: string;
  connectedStructures: string[];
  sourceIds: string[];
  reviewDate: string;
}

export interface BodyRegion {
  id: string;
  name: string;
  shortLabel: string;
  group:
    | 'head_neck'
    | 'upper_limb'
    | 'hand_finger'
    | 'trunk'
    | 'lower_limb'
    | 'foot_toe';
  laterality: Laterality;
  supportedSides: ViewSide[];
  hotspotFront?: { x: number; y: number };
  hotspotBack?: { x: number; y: number };
  thumbnailType: 'knee_photo' | 'hand' | 'foot' | 'brain' | 'heart' | 'lungs' | 'skeletal' | 'muscular' | 'nerves' | 'skin' | 'vessels' | 'generic';
  keyStructures: string[];
  summary: string;
  functions: string[];
  innervation: string;
  circulation: string;
  layers: Partial<Record<LayerId, string[]>>;
  subRegionIds?: string[];
  organId?: string;
  sourceIds: string[];
  reviewDate: string;
}

export type OrganViewId = 'primary' | 'secondary' | 'detail';

export interface OrganPin {
  id: string;
  label: string;
  /** View plate this hotspot is calibrated for; never rendered on views where the structure is hidden */
  view: OrganViewId;
  x: number; // percent 0-100 on the specified view plate
  y: number; // percent 0-100 on the specified view plate
  location: string;
  summary: string;
  functionText: string;
  innervation?: string;
  bloodSupply?: string;
  explanation: string;
}

export interface OrganData {
  id: string;
  name: string;
  latinName: string;
  system: BodySystemId;
  regionId: string;
  summary: string;
  keyFacts: string[];
  nerveSupply: string;
  bloodSupply: string;
  functions: string[];
  pins: OrganPin[];
  sourceIds: string[];
  reviewDate: string;
}

export interface SystemOverview {
  id: BodySystemId;
  name: string;
  primaryLayer: LayerId;
  summary: string;
  referenceNote: string;
}

export interface CoverageReport {
  cataloguedRegions: number;
  cataloguedStructures: number;
  cataloguedOrgans: number;
  cataloguedSystems: number;
  adultReferenceCounts: {
    bones: string;
    muscles: string;
    nervePairs: string;
    organSystems: string;
  };
  limitations: string[];
}
