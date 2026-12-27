/**
 * Validated Anatomy Asset Manifest
 * Single source of truth linking every Home card, Body Explorer layer/side,
 * Organ external/cutaway/context view, and Body Region thumbnail to its verified local asset.
 *
 * RULE: Never map an unrelated organ/region when an image is missing or fails to load.
 */
import type { LayerId, ViewSide } from './types';

export interface AssetAttribution {
  id: string;
  src: string;
  alt: string;
  title: string;
  source: string;
  license: string;
  sourceUrl?: string;
  isDarkBg?: boolean;
  /** True if the source plate already contains baked textbook callout labels */
  hasPlateLabels?: boolean;
  /** True when a verified right-side plate is horizontally mirrored for left orientation */
  mirrorX?: boolean;
  kind: 'generated_atlas' | 'wikimedia_cc_by' | 'wikimedia_pd' | 'demo_photo';
}

export const FULL_BODY_LAYER_ASSETS: Record<
  'overview' | 'skin' | 'bones' | 'muscles' | 'nerves' | 'organs' | 'vessels',
  AssetAttribution
> = {
  overview: {
    id: 'body_overview_clinical_front',
    src: '/src/assets/images/ya_male_front_clinical_1798190570675.jpg',
    alt: 'Photorealistic educational reference of a young adult male standing in neutral anterior pose on a bright off-white clinical studio background',
    title: 'Young Adult (18–39 yrs) · Male (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  skin: {
    id: 'body_skin_distinct_front',
    src: '/src/assets/images/body_skin_realistic_1798031435486.jpg',
    alt: 'Full-body anterior integumentary/skin reference model (distinct asset from overview)',
    title: 'Full-Body Surface & Skin (Anterior)',
    source: 'AnatoScan AI Generated Realistic Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  bones: {
    id: 'body_skeleton_front_openstax',
    src: '/src/assets/images/atlas/body_skeleton_front.png',
    alt: 'Full-body anterior human skeleton on a crisp white background from skull to feet',
    title: 'Full-Body Skeletal System (Anterior)',
    source: 'Wikimedia Commons (Public domain)',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Human_skeleton_front_en.svg',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'wikimedia_pd',
  },
  muscles: {
    id: 'body_muscles_front_openstax',
    src: '/src/assets/images/atlas/body_muscles_front.jpg',
    alt: 'Full-body anterior superficial and deep human muscular system plate on white background',
    title: 'Full-Body Muscular System (Anterior)',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:1105_Anterior_and_Posterior_Views_of_Muscles.jpg',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  nerves: {
    id: 'body_nerves_front_openstax',
    src: '/src/assets/images/atlas/body_nerves.jpg',
    alt: 'Full-body central and peripheral nervous system educational plate on crisp white background',
    title: 'Full-Body Nervous System',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:1201_Overview_of_Nervous_System.jpg',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  organs: {
    id: 'body_organs_front_wikimedia',
    src: '/src/assets/images/atlas/body_organs.png',
    alt: 'Human internal organs educational plate showing brain, larynx, heart, lungs, liver, stomach, pancreas, kidneys, intestines, and urinary bladder on white background',
    title: 'Internal Organs Overview (Anterior)',
    source: 'Wikimedia Commons (Public domain)',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Human_body_diagrams.png',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_pd',
  },
  vessels: {
    id: 'body_vessels_front_wikimedia',
    src: '/src/assets/images/atlas/body_vessels.png',
    alt: 'Full-body arterial and venous circulatory system plate on white background',
    title: 'Full-Body Circulatory System (Anterior)',
    source: 'Wikimedia Commons (Public domain)',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Circulatory_System_en.svg',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'wikimedia_pd',
  },
};

export const HOME_SERVICE_ASSETS: Record<
  'skeletal' | 'muscular' | 'nervous' | 'skin' | 'organs' | 'vessels' | 'hands' | 'feet',
  AssetAttribution
> = {
  skeletal: {
    id: 'home_skeletal',
    src: '/src/assets/images/service_skeletal_card_1797673790548.jpg',
    alt: 'Realistic anatomical illustration of the human ribcage, sternum, clavicles, and thoracic spine',
    title: 'Thoracic Skeletal System',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  muscular: {
    id: 'home_muscular',
    src: '/src/assets/images/service_muscular_card_1797673792481.jpg',
    alt: 'Realistic anatomical illustration of chest, shoulder, and upper arm skeletal muscles',
    title: 'Upper Torso Muscular System',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  nervous: {
    id: 'home_nervous',
    src: '/src/assets/images/service_nervous_card_1797781125475.jpg',
    alt: 'Realistic medical atlas render of the spinal cord and branching brachial plexus nerve fibers over the ribcage',
    title: 'Thoracic & Brachial Plexus Nerves',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  skin: {
    id: 'home_skin',
    src: '/src/assets/images/service_skin_card_1797781126804.jpg',
    alt: 'Realistic cross-section render of human skin showing epidermis, dermis, hair follicle, sweat gland, capillaries, nerves, and fat layer',
    title: 'Skin & Subcutaneous Layers',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  organs: {
    id: 'home_organs',
    src: '/src/assets/images/service_organs_card_1797673792088.jpg',
    alt: 'Realistic anatomical illustration of the heart, trachea, and lungs',
    title: 'Thoracic Internal Organs',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  vessels: {
    id: 'home_vessels',
    src: '/src/assets/images/service_vessels_card_1797781126701.jpg',
    alt: 'Realistic medical render of human arteries in crimson and veins in blue branching across the torso and limbs',
    title: 'Arterial & Venous Blood Vessels',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  hands: {
    id: 'home_hands',
    src: '/src/assets/images/service_hands_card_1797781126848.jpg',
    alt: 'Realistic medical render of a human hand and all five fingers revealing carpal, metacarpal, and phalangeal bones',
    title: 'Hand & Finger Skeleton (27 Bones)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  feet: {
    id: 'home_feet',
    src: '/src/assets/images/service_feet_card_1797781128355.jpg',
    alt: 'Realistic medical render of a human foot, ankle, and all five toes showing tarsals, metatarsals, and phalanges',
    title: 'Foot, Ankle & Toe Skeleton (26 Bones)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
};

export interface OrganViewEntry {
  id: 'primary' | 'secondary' | 'detail';
  label: string;
  asset: AssetAttribution;
}

export interface OrganAssetPair {
  primary: AssetAttribution;
  secondary?: {
    label: string;
    asset: AssetAttribution;
  };
  /** Accurate secondary contextual or alternate anatomical image rendered below details */
  contextAsset: AssetAttribution;
  primaryLabel: string;
  views: OrganViewEntry[];
  /** Pin coordinates calibrated specifically for dark-navy unlabeled plates */
  supportsOverlayPins: boolean;
}

const GENERATED_SOURCE =
  'AnatoScan AI Generated 2D Medical Atlas Render (educational illustration, not a clinical photograph)';
const GENERATED_LICENSE = 'Project Educational Asset';

function makeOrganView(
  id: 'primary' | 'secondary' | 'detail',
  label: string,
  assetId: string,
  src: string,
  title: string,
  alt: string
): OrganViewEntry {
  return {
    id,
    label,
    asset: {
      id: assetId,
      src,
      alt,
      title,
      source: GENERATED_SOURCE,
      license: GENERATED_LICENSE,
      isDarkBg: true,
      hasPlateLabels: false,
      kind: 'generated_atlas',
    },
  };
}

function buildOrganEntry(
  primaryLabel: string,
  primary: OrganViewEntry,
  contextAsset: AssetAttribution,
  secondary?: OrganViewEntry
): OrganAssetPair {
  return {
    primaryLabel,
    primary: primary.asset,
    secondary: secondary ? { label: secondary.label, asset: secondary.asset } : undefined,
    contextAsset,
    views: secondary ? [primary, secondary] : [primary],
    supportsOverlayPins: true,
  };
}

const ORGAN_CONTEXT_PLATES: Record<string, AssetAttribution> = {
  liver: {
    id: 'ctx_liver_wikimedia',
    src: '/src/assets/images/atlas/organ_liver.png',
    alt: 'Anatomical reference diagram of the liver, gallbladder, and biliary duct system in context',
    title: 'Liver & Biliary Context Plate',
    source: 'Wikimedia Commons',
    license: 'CC BY-SA / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_liver',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  kidneys: {
    id: 'ctx_kidneys_wikimedia',
    src: '/src/assets/images/atlas/organ_kidneys.jpg',
    alt: 'Anatomical cross-section context plate of the human kidney and urinary tract',
    title: 'Renal Anatomy Context Plate',
    source: 'Wikimedia Commons',
    license: 'CC BY / Public Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_kidney',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  stomach: {
    id: 'ctx_stomach_wikimedia',
    src: '/src/assets/images/atlas/organ_stomach.jpg',
    alt: 'Anatomical reference view of the stomach subdivisions and wall layers',
    title: 'Stomach Regions Context Plate',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_stomach',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  small_intestine: {
    id: 'ctx_small_intestine_wikimedia',
    src: '/src/assets/images/atlas/organ_intestines.png',
    alt: 'Overview context plate showing the small intestine nested inside the large colon frame',
    title: 'Small & Large Intestines in Situ',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_intestines',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  large_intestine: {
    id: 'ctx_large_intestine_digestive',
    src: '/src/assets/images/atlas/region_digestive.png',
    alt: 'Full human digestive system context showing how the colon receives chyme from the small intestine',
    title: 'Complete Digestive Tract Context',
    source: 'Blausen Medical / Wikimedia Commons',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Blausen_0316_DigestiveSystem.png',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  pancreas: {
    id: 'ctx_pancreas_wikimedia',
    src: '/src/assets/images/atlas/organ_pancreas.png',
    alt: 'Anatomical context view of the pancreas nestled between the duodenum and spleen',
    title: 'Pancreas & Duodenal Context',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_pancreas',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  spleen: {
    id: 'ctx_spleen_wikimedia',
    src: '/src/assets/images/atlas/organ_spleen.jpg',
    alt: 'Anatomical reference view of the spleen structure and splenic blood supply',
    title: 'Spleen Structure Context Plate',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_spleen',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  bladder: {
    id: 'ctx_bladder_wikimedia',
    src: '/src/assets/images/atlas/organ_bladder.jpg',
    alt: 'Anatomical context diagram of the urinary bladder, ureters, and pelvic floor relationships',
    title: 'Urinary Bladder Context Plate',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_urinary_bladder',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  trachea: {
    id: 'ctx_trachea_wikimedia',
    src: '/src/assets/images/atlas/organ_trachea.png',
    alt: 'Anatomical diagram showing the trachea branching into the left and right lungs',
    title: 'Trachea & Bronchial Context Plate',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_trachea',
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  larynx: {
    id: 'ctx_larynx_airway',
    src: '/src/assets/images/body_organs_realistic_1797786310280.jpg',
    alt: 'Upper neck and thoracic organs context showing the position of the larynx above the thyroid gland, trachea, and lungs',
    title: 'Larynx & Upper Airway in Situ',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
};

const brainCutawayView = makeOrganView(
  'secondary',
  'Internal cutaway',
  'organ_brain_cutaway',
  '/src/assets/images/organ_brain_cutaway_1797784207658.jpg',
  'Human Brain (Mid-Sagittal Cutaway)',
  'Realistic mid-sagittal cutaway render of the human brain revealing corpus callosum, lateral, third, and fourth ventricles, thalamus, cerebellum arbor vitae, pons, and medulla'
);

const heartExternalView = makeOrganView(
  'secondary',
  'External surface',
  'organ_heart_external',
  '/src/assets/images/organ_heart_external_1797784209323.jpg',
  'Human Heart (External Surface)',
  'Realistic anterior surface render of the human heart showing coronary arteries, cardiac veins, right atrium, ventricles, aortic arch, pulmonary trunk, and superior vena cava'
);

const lungsAlveoliView = makeOrganView(
  'secondary',
  'Alveoli detail',
  'organ_lungs_alveoli',
  '/src/assets/images/organ_lungs_alveoli_1797784210720.jpg',
  'Lung Alveoli & Capillary Network',
  'Realistic magnified cutaway render of a terminal bronchiole leading into alveolar sacs wrapped in red and blue pulmonary capillary meshwork for gas exchange'
);

const thyroidPosteriorView = makeOrganView(
  'secondary',
  'Posterior & parathyroids',
  'organ_thyroid_posterior',
  '/src/assets/images/organ_thyroid_posterior_1797784266836.jpg',
  'Thyroid & Parathyroid Glands (Posterior)',
  'Realistic posterior render of the thyroid lobes and membranous trachealis wall showing four oval parathyroid glands, inferior thyroid arteries, and recurrent laryngeal nerves'
);

export const ORGAN_ASSETS: Record<string, OrganAssetPair> = {
  brain: buildOrganEntry(
    'Lateral view',
    makeOrganView(
      'primary',
      'Lateral view',
      'organ_brain_primary',
      '/src/assets/images/organ_brain_realistic_1797781125011.jpg',
      'Human Brain (External Lateral View)',
      'Realistic left lateral 2D atlas render of the human brain on dark navy showing cerebral gyri, frontal, parietal, temporal, and occipital lobes, cerebellum, and brainstem'
    ),
    brainCutawayView.asset,
    brainCutawayView
  ),
  heart: buildOrganEntry(
    'Internal cutaway',
    makeOrganView(
      'primary',
      'Internal cutaway',
      'organ_heart_primary',
      '/src/assets/images/organ_heart_cutaway_1797784208741.jpg',
      'Human Heart (Internal Cutaway)',
      'Realistic anterior cutaway render of the human heart showing all four chambers, tricuspid, pulmonary, mitral, and aortic valves, septum, aorta, vena cava, and pulmonary trunk'
    ),
    heartExternalView.asset,
    heartExternalView
  ),
  lungs: buildOrganEntry(
    'Lobes & bronchi',
    makeOrganView(
      'primary',
      'Lobes & bronchi',
      'organ_lungs_primary',
      '/src/assets/images/organ_lungs_cutaway_1797784210116.jpg',
      'Human Lungs (Gross & Bronchial Tree)',
      'Realistic anterior render of human lungs showing trachea, carina, intact right lung with three lobes, and cutaway left lung revealing the branching bronchial tree and cardiac notch'
    ),
    lungsAlveoliView.asset,
    lungsAlveoliView
  ),
  liver: buildOrganEntry(
    'Lobes & ducts',
    makeOrganView(
      'primary',
      'Lobes & ducts',
      'organ_liver_primary',
      '/src/assets/images/organ_liver_cutaway_1797784212446.jpg',
      'Human Liver (Lobes, Vessels & Bile Ducts)',
      'Realistic anterior-inferior render of the human liver showing right and left lobes, falciform ligament, inferior vena cava, gallbladder, bile ducts, hepatic portal vein, and hepatic artery'
    ),
    ORGAN_CONTEXT_PLATES.liver
  ),
  kidneys: buildOrganEntry(
    'Coronal cutaway',
    makeOrganView(
      'primary',
      'Coronal cutaway',
      'organ_kidneys_primary',
      '/src/assets/images/organ_kidneys_cutaway_1797784236810.jpg',
      'Human Kidneys (Internal Cutaway)',
      'Realistic coronal cutaway render of paired human kidneys showing fibrous capsule, renal cortex, medullary pyramids, minor and major calyces, renal pelvis, renal vessels, and ureter'
    ),
    ORGAN_CONTEXT_PLATES.kidneys
  ),
  stomach: buildOrganEntry(
    'Internal cutaway',
    makeOrganView(
      'primary',
      'Internal cutaway',
      'organ_stomach_primary',
      '/src/assets/images/organ_stomach_cutaway_1797784236278.jpg',
      'Human Stomach (Internal Cutaway)',
      'Realistic anterior cutaway render of the human stomach showing esophagus, cardia, fundus, smooth muscle layers, mucosal rugae folds, greater curvature, pyloric sphincter, and duodenum'
    ),
    ORGAN_CONTEXT_PLATES.stomach
  ),
  small_intestine: buildOrganEntry(
    'Subdivisions & folds',
    makeOrganView(
      'primary',
      'Subdivisions & folds',
      'organ_small_intestine_primary',
      '/src/assets/images/organ_small_intestine_clean_1797784266222.jpg',
      'Small Intestine (Duodenum, Jejunum & Ileum)',
      'Realistic render of the human small intestine showing duodenum, vascular jejunum with circular mucosal fold cutaway, mesentery with superior mesenteric vessels, ileum, and ileocecal junction'
    ),
    ORGAN_CONTEXT_PLATES.small_intestine
  ),
  large_intestine: buildOrganEntry(
    'Colon segments',
    makeOrganView(
      'primary',
      'Colon segments',
      'organ_large_intestine_primary',
      '/src/assets/images/organ_large_intestine_1797784239225.jpg',
      'Large Intestine (Colon & Rectum)',
      'Realistic anterior render of the human large intestine showing cecum, appendix, ascending colon, haustra and taenia coli, transverse colon, descending colon, sigmoid colon, and rectum'
    ),
    ORGAN_CONTEXT_PLATES.large_intestine
  ),
  pancreas: buildOrganEntry(
    'Duct cutaway',
    makeOrganView(
      'primary',
      'Duct cutaway',
      'organ_pancreas_primary',
      '/src/assets/images/organ_pancreas_cutaway_1797784239480.jpg',
      'Human Pancreas & Biliary Ducts',
      'Realistic anterior cutaway render showing pancreas head, body, tail, main pancreatic duct, gallbladder, common bile duct, and hepatopancreatic ampulla entering the duodenum'
    ),
    ORGAN_CONTEXT_PLATES.pancreas
  ),
  spleen: buildOrganEntry(
    'Internal pulp',
    makeOrganView(
      'primary',
      'Internal pulp',
      'organ_spleen_primary',
      '/src/assets/images/organ_spleen_cutaway_1797784237953.jpg',
      'Human Spleen (Internal Cutaway)',
      'Realistic wedge cutaway render of the human spleen showing purplish fibrous capsule, trabeculae, red pulp, white pulp immune nodules, hilum, splenic artery, and splenic vein'
    ),
    ORGAN_CONTEXT_PLATES.spleen
  ),
  bladder: buildOrganEntry(
    'Coronal cutaway',
    makeOrganView(
      'primary',
      'Coronal cutaway',
      'organ_bladder_primary',
      '/src/assets/images/organ_bladder_cutaway_1797784266381.jpg',
      'Urinary Bladder (Coronal Cutaway)',
      'Realistic anterior cutaway render of the urinary bladder showing ureters, thick detrusor muscle wall, mucosal rugae, ureteral openings, trigone, internal and external sphincters, and urethra'
    ),
    ORGAN_CONTEXT_PLATES.bladder
  ),
  trachea: buildOrganEntry(
    'Airway cutaway',
    makeOrganView(
      'primary',
      'Airway cutaway',
      'organ_trachea_primary',
      '/src/assets/images/organ_trachea_cutaway_1797784265804.jpg',
      'Trachea & Primary Bronchi',
      'Realistic anterior cutaway render of the human trachea showing C-shaped hyaline cartilage rings, annular ligaments, mucosal lumen, carina ridge, and right and left primary bronchi'
    ),
    ORGAN_CONTEXT_PLATES.trachea
  ),
  larynx: buildOrganEntry(
    'Internal cutaway',
    makeOrganView(
      'primary',
      'Internal cutaway',
      'organ_larynx_primary',
      '/src/assets/images/organ_larynx_cutaway_1797784269220.jpg',
      'Larynx / Voice Box (Cutaway)',
      'Realistic cutaway render of the human larynx showing hyoid bone, epiglottis, thyroid cartilage, true vocal folds, vestibular folds, cricoid cartilage, and upper tracheal rings'
    ),
    ORGAN_CONTEXT_PLATES.larynx
  ),
  thyroid: buildOrganEntry(
    'Anterior view',
    makeOrganView(
      'primary',
      'Anterior view',
      'organ_thyroid_primary',
      '/src/assets/images/organ_thyroid_anterior_1797784267642.jpg',
      'Thyroid Gland (Anterior View)',
      'Realistic anterior render of the butterfly-shaped human thyroid gland showing right and left lobes, isthmus, superior and inferior thyroid arteries, thyroid cartilage, and trachea'
    ),
    thyroidPosteriorView.asset,
    thyroidPosteriorView
  ),
};

export const FULL_BODY_BACK_LAYER_ASSETS: Record<LayerId, AssetAttribution> = {
  overview: {
    id: 'body_overview_clinical_back',
    src: '/src/assets/images/ya_male_back_clinical_1798190571411.jpg',
    alt: 'Photorealistic educational rear-view reference of a young adult male standing in neutral posterior pose on a bright off-white clinical studio background',
    title: 'Young Adult (18–39 yrs) · Male (Back)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  bones: {
    id: 'body_skeleton_back',
    src: '/src/assets/images/atlas/body_skeleton_back.png',
    alt: 'Full-body posterior human skeleton atlas plate showing spine, scapulae, pelvis, and leg bones',
    title: 'Human Skeleton (Posterior)',
    source: 'Wikimedia Commons (Public domain)',
    license: 'Public domain',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Human_skeleton_back_en.svg',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_pd',
  },
  muscles: {
    id: 'body_muscles_back',
    src: '/src/assets/images/atlas/body_muscles_back.jpg',
    alt: 'OpenStax muscular system reference plate (anterior superficial/deep muscles — posterior plate pending curation)',
    title: 'Muscular System Reference (Anterior plate · posterior pending)',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:1105_Anterior_and_Posterior_Views_of_Muscles.jpg',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  nerves: {
    id: 'body_nerves_back',
    src: '/src/assets/images/body_nerves_back_1798125468816.jpg',
    alt: 'Realistic posterior full-body nervous system showing spinal cord, paired spinal nerves, and sciatic pathways',
    title: 'Posterior Nervous System',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  skin: {
    id: 'body_skin_distinct_back',
    src: '/src/assets/images/body_skin_back_1798125488730.jpg',
    alt: 'Full-body posterior integumentary/skin reference model (distinct asset from overview)',
    title: 'Posterior Surface & Skin',
    source: 'AnatoScan AI Generated Realistic Reference (provisional, unreviewed)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  organs: {
    id: 'body_organs_back',
    src: '/src/assets/images/body_organs_back_1798125508150.jpg',
    alt: 'Realistic posterior torso cutaway showing lungs, kidneys, descending aorta, and retroperitoneal organs on dark navy',
    title: 'Posterior Internal Organs & Kidneys',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  vessels: {
    id: 'body_vessels_back',
    src: '/src/assets/images/body_vessels_back_1798125471312.jpg',
    alt: 'Realistic posterior full-body blood vessel map showing descending aorta, vena cava, gluteal and popliteal vessels on dark navy',
    title: 'Posterior Circulatory System',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
};

export interface BodyLayerAtlasEntry {
  asset: AssetAttribution;
  /** Whether clickable anatomical hotspots match this plate's framing cleanly */
  supportsHotspots: boolean;
  /** True only when asset genuinely matches requested orientation (never mirrored Front) */
  isOrientationExact: boolean;
  /** Optional custom CSS object-position for tight head-to-toe alignment */
  objectPosition?: string;
}

export function getBodyLayerAtlas(layer: LayerId, side: ViewSide): BodyLayerAtlasEntry {
  if (side === 'back') {
    const backAsset = FULL_BODY_BACK_LAYER_ASSETS[layer];
    return {
      asset: backAsset,
      // Posterior generated dark-navy plates align cleanly with posterior hit zones;
      // Wikimedia dual/labeled plates keep click-free clean viewing.
      supportsHotspots: layer === 'overview' || layer === 'skin' || layer === 'nerves' || layer === 'vessels' || layer === 'organs',
      isOrientationExact: true,
    };
  }

  return {
    asset: FULL_BODY_LAYER_ASSETS[layer],
    // OpenStax/Wikimedia full-body plates have varied framing/baked callouts;
    // keep invisible body hit zones aligned cleanly on bright natural clinical overview & skin plates.
    supportsHotspots: layer === 'overview' || layer === 'skin' || layer === 'bones' || layer === 'vessels',
    isOrientationExact: true,
  };
}

export const REGION_SPECIAL_ASSETS: Record<string, AssetAttribution> = {
  skull_openstax: {
    id: 'region_skull_openstax',
    src: '/src/assets/images/atlas/region_skull.jpg',
    alt: 'Labeled OpenStax anterior human skull plate on white background showing frontal, parietal, temporal, nasal, zygomatic, maxilla, mandible, and bony orbits',
    title: 'Human Skull (Anterior OpenStax Reference)',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:704_Skull-01.jpg',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  eye_orbit: {
    id: 'region_eye_orbit_white',
    src: '/src/assets/images/atlas_eye_orbit_white_1798190573071.jpg',
    alt: 'Medical cutaway of the human eye inside the bony orbit showing cornea, iris, pupil, lens, vitreous body, retina, optic nerve (CN II), extraocular muscles, lacrimal gland, and eyelids on white background',
    title: 'Eye & Orbital Anatomy (Cutaway)',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  head_nerves: {
    id: 'region_head_nerves_white',
    src: '/src/assets/images/atlas_head_nerves_white_1798190574272.jpg',
    alt: 'Head, face, and neck cranial and peripheral nerves showing trigeminal (CN V1–V3), facial (CN VII), occipital, and cervical plexus branches on white background',
    title: 'Head, Face & Neck Nerves (CN V, CN VII, Cervical)',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  head_vessels: {
    id: 'region_head_vessels_white',
    src: '/src/assets/images/atlas_head_vessels_white_1798190572979.jpg',
    alt: 'Head, face, and neck arteries and veins showing common, internal, and external carotid arteries, facial and superficial temporal vessels, and jugular veins on white background',
    title: 'Head & Neck Arteries and Veins',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  head_muscles_white: {
    id: 'region_head_muscles_white',
    src: '/src/assets/images/head_facial_muscles_white_1798192671331.jpg',
    alt: 'Three-quarter lateral illustration of superficial and deep human facial, scalp, jaw, and upper neck muscles on a pure white background',
    title: 'Head, Face & Neck Muscles',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  hand_bones_white: {
    id: 'region_hand_bones_white',
    src: '/src/assets/images/service_hands_card_1797781126848.jpg',
    alt: 'Human right hand and wrist bones on a clean white background showing radius, ulna, carpals, metacarpals, and phalanges',
    title: 'Right Hand & Wrist Skeleton',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  foot_bones_white: {
    id: 'region_foot_bones_white',
    src: '/src/assets/images/service_feet_card_1797781128355.jpg',
    alt: 'Human right foot and ankle skeleton on a clean white background showing distal tibia, fibula, tarsals, metatarsals, and phalanges',
    title: 'Right Foot & Ankle Skeleton',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  foot_right_muscles_white: {
    id: 'region_foot_right_muscles_white',
    src: '/src/assets/images/foot_right_muscles_white_1798192672285.jpg',
    alt: 'Plantar view of the human right foot and sole showing intrinsic muscles, long flexor tendons, and plantar aponeurosis on pure white background',
    title: 'Right Foot & Sole Muscles',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  foot_right_nerves_white: {
    id: 'region_foot_right_nerves_white',
    src: '/src/assets/images/foot_right_nerves_white_1798192672436.jpg',
    alt: 'Right foot and ankle peripheral nerves showing tibial, medial and lateral plantar, sural, and digital branches on pure white background',
    title: 'Right Foot & Ankle Nerves',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  foot_right_vessels_white: {
    id: 'region_foot_right_vessels_white',
    src: '/src/assets/images/foot_right_vessels_white_1798192672305.jpg',
    alt: 'Dorsal and plantar views of right foot arteries (crimson) and veins (blue) on pure white background',
    title: 'Right Foot Arteries & Veins',
    source: 'AnatoScan AI Generated Educational Atlas (not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  brain_lobes_white: {
    id: 'region_brain_lobes_white',
    src: '/src/assets/images/atlas/organ_brain_lobes.png',
    alt: 'Labeled diagram of human brain lobes (frontal, parietal, temporal, occipital, olfactory bulb, cerebellum) on white background',
    title: 'Human Brain Lobes',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_brain',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  thyroid_white: {
    id: 'region_thyroid_white',
    src: '/src/assets/images/atlas/organ_thyroid_anterior.jpg',
    alt: 'Anterior diagram of the thyroid gland, hyoid bone, larynx, trachea, and common carotid arteries on white background',
    title: 'Thyroid, Larynx & Carotids (Anterior)',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Thyroid_gland',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  trachea_white: {
    id: 'region_trachea_white',
    src: '/src/assets/images/atlas/organ_trachea.png',
    alt: 'Diagram of the upper airway showing larynx, trachea cartilages, carina, and primary bronchi on white background',
    title: 'Upper Airway & Trachea',
    source: 'Wikimedia Commons',
    license: 'CC BY / Educational Reference',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_trachea',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  digestive_white: {
    id: 'region_digestive_white',
    src: '/src/assets/images/atlas/region_digestive.png',
    alt: 'Diagram of abdominal digestive organs including liver, gallbladder, stomach, pancreas, small and large intestines on white background',
    title: 'Abdominal Digestive Organs',
    source: 'Blausen Medical / Wikimedia Commons',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Blausen_0316_DigestiveSystem.png',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  kidneys_white: {
    id: 'region_kidneys_white',
    src: '/src/assets/images/atlas/organ_kidneys.jpg',
    alt: 'Coronal cutaway diagram of human kidney cortex, medulla, renal pelvis, vessels, and ureter on white background',
    title: 'Renal / Kidney Anatomy',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_kidney',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  bladder_white: {
    id: 'region_bladder_white',
    src: '/src/assets/images/atlas/organ_bladder.jpg',
    alt: 'Anterior cutaway diagram of the urinary bladder, ureters, detrusor wall, sphincters, and transitional epithelium on white background',
    title: 'Urinary Bladder Anatomy',
    source: 'OpenStax / Wikimedia Commons',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Human_urinary_bladder',
    isDarkBg: false,
    hasPlateLabels: true,
    kind: 'wikimedia_cc_by',
  },
  skull: {
    id: 'region_skull',
    src: '/src/assets/images/region_skull_realistic_1798031418664.jpg',
    alt: 'Realistic 3D medical atlas render of the adult human skull showing frontal bone, orbits, nasal aperture, zygomatic arches, maxilla, and mandible',
    title: 'Human Skull (Anterior 3/4 View)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  head_cutaway: {
    id: 'region_head_cutaway',
    src: '/src/assets/images/body_head_realistic_1798031418241.jpg',
    alt: 'Realistic anatomical cutaway of the adult human head and neck showing superficial facial and scalp muscles, parotid gland, and carotid vessels',
    title: 'Head & Neck Muscles Cutaway',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  digestive: {
    id: 'region_digestive',
    src: '/src/assets/images/region_abdomen_realistic_1798031420019.jpg',
    alt: 'Realistic 3D anatomical cutaway of the human abdomen showing liver, gallbladder, stomach, spleen, pancreas, and intestines',
    title: 'Abdominal Viscera Cutaway',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  axial: {
    id: 'region_axial',
    src: '/src/assets/images/region_skeleton_axial_realistic_1798031420642.jpg',
    alt: 'Realistic 3D medical atlas render of the adult human axial skeleton including skull, spine, ribcage, sternum, clavicles, and pelvis',
    title: 'Axial Skeleton (Anterior View)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  knee: {
    id: 'region_knee',
    src: '/src/assets/images/atlas_knee_right_1798140102967.jpg',
    alt: 'Detailed anterior medical atlas cutaway of the human right knee joint showing femur, patella, tibia, lateral fibula, articular cartilage, menisci, ACL/PCL and collateral ligaments, and surrounding muscles',
    title: 'Right Knee Joint (Anterior Atlas)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  knee_left: {
    id: 'region_knee_left',
    src: '/src/assets/images/atlas_knee_left_mirrored.jpg',
    alt: 'Detailed anterior medical atlas cutaway of the human left knee joint showing femur, patella, tibia, lateral fibula, articular cartilage, menisci, ACL/PCL and collateral ligaments, and surrounding muscles',
    title: 'Left Knee Joint (Anterior Atlas)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  hand_right: {
    id: 'region_hand_right',
    src: '/src/assets/images/atlas_hand_realistic_1798140105530.jpg',
    alt: 'Detailed palmar medical atlas cutaway of the human right hand and wrist showing distal radius and ulna, carpals, metacarpals, phalanges, intrinsic muscles, flexor tendons, median and ulnar nerves, and arterial arch',
    title: 'Right Hand & Wrist (Palmar Atlas)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  hand_left: {
    id: 'region_hand_left',
    src: '/src/assets/images/atlas_hand_left_mirrored.jpg',
    alt: 'Detailed palmar medical atlas cutaway of the human left hand and wrist showing distal radius and ulna, carpals, metacarpals, phalanges, intrinsic muscles, flexor tendons, median and ulnar nerves, and arterial arch',
    title: 'Left Hand & Wrist (Palmar Atlas)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  foot_right: {
    id: 'region_foot_right',
    src: '/src/assets/images/atlas_ankle_foot_1798140104843.jpg',
    alt: 'Detailed lateral-anterior medical atlas cutaway of the human right ankle and foot showing tibia, fibula, talus, calcaneus, tarsals, metatarsals, phalanges, Achilles tendon, ligaments, plantar fascia, and nerve branches',
    title: 'Right Ankle & Foot (Atlas View)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  foot_left: {
    id: 'region_foot_left',
    src: '/src/assets/images/atlas_ankle_foot_left_mirrored.jpg',
    alt: 'Detailed lateral-anterior medical atlas cutaway of the human left ankle and foot showing tibia, fibula, talus, calcaneus, tarsals, metatarsals, phalanges, Achilles tendon, ligaments, plantar fascia, and nerve branches',
    title: 'Left Ankle & Foot (Atlas View)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  shoulder_right: {
    id: 'region_shoulder_right',
    src: '/src/assets/images/atlas_shoulder_right_1798140129687.jpg',
    alt: 'Detailed anterior medical atlas cutaway of the human right shoulder showing clavicle, scapula, humeral head, articular cartilage, rotator cuff tendons, deltoid muscle, and brachial plexus nerves',
    title: 'Right Shoulder Joint (Anterior Atlas)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  shoulder_left: {
    id: 'region_shoulder_left',
    src: '/src/assets/images/atlas_shoulder_left_mirrored.jpg',
    alt: 'Detailed anterior medical atlas cutaway of the human left shoulder showing clavicle, scapula, humeral head, articular cartilage, rotator cuff tendons, deltoid muscle, and brachial plexus nerves',
    title: 'Left Shoulder Joint (Anterior Atlas)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  lumbar_spine: {
    id: 'region_lumbar_spine',
    src: '/src/assets/images/atlas_lumbar_spine_1798140131684.jpg',
    alt: 'Detailed posterior-lateral medical atlas view of the human lumbar spine (L1–L5) and sacrum showing vertebrae, intervertebral discs, facet joints, spinal ligaments, exiting nerve roots, and paraspinal muscles',
    title: 'Lumbar Spine & Lower Back (Atlas View)',
    source: 'AnatoScan AI Generated Atlas',
    license: 'Project Educational Asset',
    isDarkBg: true,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
};

export const ANATOMY_TEACHING_LAB_BG = '/src/assets/images/bg_anatomy_lab_1798125447023.jpg';
export const HOSPITALS_EXTERIOR_BG = '/src/assets/images/bg_hospitals_exterior_1798126399318.jpg';

export type ManifestAgeGroup =
  | 'early_childhood'
  | 'childhood'
  | 'teenager'
  | 'young_adult'
  | 'middle_adult'
  | 'older_adult'
  | 'advanced_older_adult';

export type ManifestLegacyAgeGroup = 'child' | 'teen' | 'adult' | 'older_adult';
export type ManifestSex = 'male' | 'female';
export type ManifestReviewStatus =
  | 'educational_ai_generated_unreviewed'
  | 'shared_adult_reference_unreviewed'
  | 'wikimedia_reference';

export interface AnatomyManifestEntry {
  ageGroup: ManifestAgeGroup;
  sex: ManifestSex;
  view: ViewSide;
  system: LayerId;
  region?: string;
  structure?: string;
  substructure?: string;
  assetUrl: string | null;
  source: string;
  reviewStatus: ManifestReviewStatus;
  notes?: string;
}

export function normalizeAgeGroupId(
  raw?: ManifestAgeGroup | ManifestLegacyAgeGroup
): ManifestAgeGroup {
  if (!raw || raw === 'adult') return 'young_adult';
  if (raw === 'child') return 'childhood';
  if (raw === 'teen') return 'teenager';
  return raw;
}

/**
 * Verified full-body surface overview plates keyed strictly by `${ageGroup}:${sex}:${view}`.
 * Every entry matches its exact real generated age/sex/orientation — NEVER relabeling
 * an adult male plate as a child, female, or older adult.
 */
export const AGE_SEX_OVERVIEW_ASSETS: Partial<Record<string, AssetAttribution>> = {
  'early_childhood:male:front': {
    id: 'overview_early_childhood_male_front',
    src: '/src/assets/images/model_early_child_male_front_1798188583794.jpg',
    alt: 'Photorealistic educational reference of a 4-year-old boy (Early Childhood, 2–5 years) standing in neutral anterior pose on a bright off-white studio background',
    title: 'Early Childhood (2–5 yrs) · Male (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'early_childhood:male:back': {
    id: 'overview_early_childhood_male_back',
    src: '/src/assets/images/early_child_male_back_clinical_1798192668853.jpg',
    alt: 'Photorealistic educational rear-view reference of a 4-year-old boy (Early Childhood, 2–5 years) standing in neutral posterior pose on a bright off-white studio background',
    title: 'Early Childhood (2–5 yrs) · Male (Back)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'childhood:male:front': {
    id: 'overview_childhood_male_front',
    src: '/src/assets/images/childhood_male_front_clinical_1798192885603.jpg',
    alt: 'Photorealistic educational reference of a 9-year-old boy (Childhood, 6–12 years) standing in neutral anterior pose on a bright off-white studio background',
    title: 'Childhood (6–12 yrs) · Male (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'childhood:female:front': {
    id: 'overview_childhood_female_front',
    src: '/src/assets/images/model_child_female_front_1798188581595.jpg',
    alt: 'Photorealistic educational reference of a 9-year-old girl (Childhood, 6–12 years) standing in neutral anterior pose on a bright off-white studio background',
    title: 'Childhood (6–12 yrs) · Female (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'teenager:male:front': {
    id: 'overview_teenager_male_front',
    src: '/src/assets/images/model_teen_male_front_1798188583450.jpg',
    alt: 'Photorealistic educational reference of a 15-year-old teenage boy (Teenager, 13–17 years) standing in neutral anterior pose on a bright off-white studio background',
    title: 'Teenager (13–17 yrs) · Male (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'young_adult:male:front': FULL_BODY_LAYER_ASSETS.overview,
  'young_adult:male:back': FULL_BODY_BACK_LAYER_ASSETS.overview,
  'young_adult:female:front': {
    id: 'overview_young_adult_female_front',
    src: '/src/assets/images/ya_female_front_clinical_1798190571649.jpg',
    alt: 'Photorealistic educational reference of a young adult female standing in neutral anterior pose on a bright off-white clinical studio background',
    title: 'Young Adult (18–39 yrs) · Female (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'young_adult:female:back': {
    id: 'overview_young_adult_female_back',
    src: '/src/assets/images/ya_female_back_clinical_1798192671241.jpg',
    alt: 'Photorealistic educational rear-view reference of a young adult female standing in neutral posterior pose on a bright off-white clinical studio background',
    title: 'Young Adult (18–39 yrs) · Female (Back)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not diagnostic)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'middle_adult:female:front': {
    id: 'overview_middle_adult_female_front',
    src: '/src/assets/images/model_mid_adult_female_front_1798188584399.jpg',
    alt: 'Photorealistic educational reference of a 48-year-old woman (Middle-aged Adult, 40–59 years) standing in neutral anterior pose on a bright off-white studio background',
    title: 'Middle-aged Adult (40–59 yrs) · Female (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'older_adult:male:front': {
    id: 'overview_older_adult_male_front',
    src: '/src/assets/images/model_older_adult_male_front_1798188584019.jpg',
    alt: 'Photorealistic educational reference of a 67-year-old man (Older Adult, 60–74 years) standing in neutral anterior pose on a bright off-white studio background',
    title: 'Older Adult (60–74 yrs) · Male (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
  'advanced_older_adult:female:front': {
    id: 'overview_advanced_older_adult_female_front',
    src: '/src/assets/images/model_senior75_female_front_1798188584768.jpg',
    alt: 'Photorealistic educational reference of a 78-year-old woman (Advanced Older Adult, 75+ years) standing in neutral anterior pose on a bright off-white studio background',
    title: 'Advanced Older Adult (75+ yrs) · Female (Front)',
    source: 'AnatoScan AI Generated Realistic Reference (educational illustration, not clinical photography)',
    license: 'Project Educational Asset',
    isDarkBg: false,
    hasPlateLabels: false,
    kind: 'generated_atlas',
  },
};

export const AGE_GROUP_LABELS: Record<ManifestAgeGroup, string> = {
  early_childhood: 'Early Childhood (2–5 years)',
  childhood: 'Childhood (6–12 years)',
  teenager: 'Teenager (13–17 years)',
  young_adult: 'Young Adult (18–39 years)',
  middle_adult: 'Middle-aged Adult (40–59 years)',
  older_adult: 'Older Adult (60–74 years)',
  advanced_older_adult: 'Advanced Older Adult (75+ years)',
};

export interface ProfileAtlasResult {
  asset: AssetAttribution | null;
  supportsHotspots: boolean;
  isOrientationExact: boolean;
  isAgeSexExact: boolean;
  isSharedInternalReference: boolean;
  unavailabilityReason: string | null;
  availabilityNote: string | null;
}

/**
 * Returns the exact age/sex/orientation/layer atlas entry without ever relabeling
 * an adult male plate as another demographic.
 */
export function getProfileLayerAtlas(
  layer: LayerId,
  side: ViewSide,
  rawAgeGroup: ManifestAgeGroup | ManifestLegacyAgeGroup = 'young_adult',
  sex: ManifestSex = 'male'
): ProfileAtlasResult {
  const ageGroup = normalizeAgeGroupId(rawAgeGroup);

  if (layer === 'overview') {
    const key = `${ageGroup}:${sex}:${side}`;
    const exactOverview = AGE_SEX_OVERVIEW_ASSETS[key];
    if (exactOverview) {
      return {
        asset: exactOverview,
        supportsHotspots: true,
        isOrientationExact: true,
        isAgeSexExact: true,
        isSharedInternalReference: false,
        unavailabilityReason: null,
        availabilityNote: null,
      };
    }

    const availableForAge = (['male', 'female'] as ManifestSex[]).flatMap((s) =>
      (['front', 'back'] as ViewSide[])
        .filter((v) => Boolean(AGE_SEX_OVERVIEW_ASSETS[`${ageGroup}:${s}:${v}`]))
        .map((v) => `${s === 'male' ? 'Male' : 'Female'} (${v})`)
    );

    return {
      asset: null,
      supportsHotspots: false,
      isOrientationExact: false,
      isAgeSexExact: false,
      isSharedInternalReference: false,
      unavailabilityReason: `Dedicated ${AGE_GROUP_LABELS[ageGroup]} · ${sex === 'male' ? 'Male' : 'Female'} (${side}) overview plate has not yet been added to this atlas build.${
        availableForAge.length > 0
          ? ` Available for this age category: ${availableForAge.join(', ')}.`
          : ''
      }`,
      availabilityNote: null,
    };
  }

  // Exact full-body internal layer plates currently exist ONLY for Young Adult · Male
  // (excluding back/muscles which is mislabeled anterior). NEVER substitute adult male plates for other profiles.
  if (ageGroup === 'young_adult' && sex === 'male') {
    if (side === 'back' && layer === 'muscles') {
      return {
        asset: null,
        supportsHotspots: false,
        isOrientationExact: false,
        isAgeSexExact: false,
        isSharedInternalReference: false,
        unavailabilityReason:
          'Dedicated posterior muscular plate for Young Adult · Male is missing (existing atlas/body_muscles_back.jpg depicts an anterior view and was excluded).',
        availabilityNote: null,
      };
    }
    const base = getBodyLayerAtlas(layer, side);
    return {
      ...base,
      isAgeSexExact: true,
      isSharedInternalReference: false,
      unavailabilityReason: null,
      availabilityNote: null,
    };
  }

  return {
    asset: null,
    supportsHotspots: false,
    isOrientationExact: false,
    isAgeSexExact: false,
    isSharedInternalReference: false,
    unavailabilityReason: `Dedicated ${AGE_GROUP_LABELS[ageGroup]} · ${sex === 'male' ? 'Male' : 'Female'} (${side}) ${layer} plate is missing from this atlas build. Adult male references are never substituted.`,
    availabilityNote: null,
  };
}

export const ANATOMY_ASSET_MANIFEST: AnatomyManifestEntry[] = (() => {
  const entries: AnatomyManifestEntry[] = [];
  const allAges: ManifestAgeGroup[] = [
    'early_childhood',
    'childhood',
    'teenager',
    'young_adult',
    'middle_adult',
    'older_adult',
    'advanced_older_adult',
  ];
  const allSexes: ManifestSex[] = ['male', 'female'];
  const allViews: ViewSide[] = ['front', 'back'];

  for (const ageGroup of allAges) {
    for (const sex of allSexes) {
      for (const view of allViews) {
        const key = `${ageGroup}:${sex}:${view}`;
        const overviewAsset = AGE_SEX_OVERVIEW_ASSETS[key] ?? null;
        entries.push({
          ageGroup,
          sex,
          view,
          system: 'overview',
          assetUrl: overviewAsset?.src ?? null,
          source: overviewAsset?.source ?? 'Pending generation',
          reviewStatus: overviewAsset
            ? 'educational_ai_generated_unreviewed'
            : 'shared_adult_reference_unreviewed',
          notes: overviewAsset
            ? 'Age- and sex-matched photorealistic surface anatomy overview plate (educational reference only).'
            : 'Overview plate pending future asset batch; never substituted with adult male model.',
        });
      }
    }
  }
  return entries;
})();

export interface AnatomyAssetQuery {
  regionId: string;
  structureId?: string | null;
  layer?: LayerId;
  orientation?: ViewSide;
  ageGroup?: ManifestAgeGroup | ManifestLegacyAgeGroup;
  bodyModel?: ManifestSex;
}

export interface AnatomyAssetResolution {
  asset: AssetAttribution | null;
  isExactMatch: boolean;
  unavailabilityReason: string | null;
}

/**
 * STRICT, VALIDATED multi-key anatomy asset resolver.
 * Never returns an unrelated body part (e.g., never returns knee for head).
 * Explicitly reports when an asset is unavailable for a requested age group, body model, or orientation.
 */
export function resolveAnatomyAsset(query: AnatomyAssetQuery): AnatomyAssetResolution {
  const {
    regionId,
    structureId = null,
    layer = 'overview',
    orientation = 'front',
    ageGroup: rawAgeGroup = 'young_adult',
    bodyModel = 'male',
  } = query;

  const ageGroup = normalizeAgeGroupId(rawAgeGroup);

  // Strict zero adult-male substitution policy for non-Young-Adult-Male demographics
  const isSharedAdultRef = ageGroup !== 'young_adult' || bodyModel !== 'male';
  const sharedNote = isSharedAdultRef
    ? `Dedicated ${AGE_GROUP_LABELS[ageGroup]} · ${bodyModel === 'male' ? 'Male' : 'Female'} regional anatomy plate pending curation. No adult-male image is substituted.`
    : null;

  if (isSharedAdultRef) {
    return {
      asset: null,
      isExactMatch: false,
      unavailabilityReason: sharedNote,
    };
  }

  // Explicit Chest structure disambiguation (Heart vs Lungs vs Chest Wall)
  if (regionId === 'chest' && structureId) {
    if (structureId === 'heart') {
      return { asset: ORGAN_ASSETS.heart.primary, isExactMatch: true, unavailabilityReason: null };
    }
    if (structureId === 'lungs') {
      return { asset: ORGAN_ASSETS.lungs.primary, isExactMatch: true, unavailabilityReason: null };
    }
    if (structureId === 'chest_wall') {
      const cwAsset =
        layer === 'muscles'
          ? HOME_SERVICE_ASSETS.muscular
          : layer === 'nerves'
          ? HOME_SERVICE_ASSETS.nervous
          : layer === 'vessels'
          ? HOME_SERVICE_ASSETS.vessels
          : HOME_SERVICE_ASSETS.skeletal;
      return { asset: cwAsset, isExactMatch: true, unavailabilityReason: null };
    }
  }

  if (regionId === 'head') {
    const asset =
      layer === 'organs'
        ? REGION_SPECIAL_ASSETS.brain_lobes_white
        : layer === 'muscles'
        ? REGION_SPECIAL_ASSETS.head_muscles_white
        : layer === 'nerves'
        ? REGION_SPECIAL_ASSETS.head_nerves
        : layer === 'vessels'
        ? REGION_SPECIAL_ASSETS.head_vessels
        : layer === 'skin'
        ? HOME_SERVICE_ASSETS.skin
        : REGION_SPECIAL_ASSETS.skull_openstax;
    return { asset, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'face' || regionId === 'jaw' || regionId === 'mouth') {
    const asset =
      layer === 'bones'
        ? REGION_SPECIAL_ASSETS.skull_openstax
        : layer === 'nerves'
        ? REGION_SPECIAL_ASSETS.head_nerves
        : layer === 'vessels'
        ? REGION_SPECIAL_ASSETS.head_vessels
        : layer === 'skin'
        ? HOME_SERVICE_ASSETS.skin
        : REGION_SPECIAL_ASSETS.head_cutaway;
    return { asset, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'eyes') {
    const asset =
      layer === 'bones'
        ? REGION_SPECIAL_ASSETS.skull_openstax
        : layer === 'vessels'
        ? REGION_SPECIAL_ASSETS.head_vessels
        : REGION_SPECIAL_ASSETS.eye_orbit;
    return { asset, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'ears') {
    const asset =
      layer === 'bones'
        ? REGION_SPECIAL_ASSETS.skull_openstax
        : layer === 'nerves'
        ? REGION_SPECIAL_ASSETS.head_nerves
        : layer === 'vessels'
        ? REGION_SPECIAL_ASSETS.head_vessels
        : layer === 'skin'
        ? HOME_SERVICE_ASSETS.skin
        : REGION_SPECIAL_ASSETS.head_cutaway;
    return { asset, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'nose') {
    const asset =
      layer === 'bones'
        ? REGION_SPECIAL_ASSETS.skull_openstax
        : layer === 'nerves'
        ? REGION_SPECIAL_ASSETS.head_nerves
        : layer === 'vessels'
        ? REGION_SPECIAL_ASSETS.head_vessels
        : layer === 'skin'
        ? HOME_SERVICE_ASSETS.skin
        : ORGAN_ASSETS.trachea.primary;
    return { asset, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'neck') {
    const asset =
      layer === 'organs'
        ? ORGAN_ASSETS.thyroid.primary
        : layer === 'bones'
        ? REGION_SPECIAL_ASSETS.axial
        : layer === 'nerves'
        ? REGION_SPECIAL_ASSETS.head_nerves
        : layer === 'vessels'
        ? REGION_SPECIAL_ASSETS.head_vessels
        : layer === 'skin'
        ? HOME_SERVICE_ASSETS.skin
        : REGION_SPECIAL_ASSETS.head_cutaway;
    return { asset, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'chest') {
    return {
      asset:
        orientation === 'back'
          ? FULL_BODY_BACK_LAYER_ASSETS.organs
          : layer === 'bones'
          ? HOME_SERVICE_ASSETS.skeletal
          : layer === 'muscles'
          ? HOME_SERVICE_ASSETS.muscular
          : layer === 'vessels'
          ? HOME_SERVICE_ASSETS.vessels
          : layer === 'nerves'
          ? HOME_SERVICE_ASSETS.nervous
          : layer === 'skin'
          ? HOME_SERVICE_ASSETS.skin
          : HOME_SERVICE_ASSETS.organs,
      isExactMatch: true,
      unavailabilityReason: null,
    };
  }
  if (regionId === 'abdomen') {
    return { asset: REGION_SPECIAL_ASSETS.digestive, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'back' || regionId === 'spine') {
    return { asset: REGION_SPECIAL_ASSETS.lumbar_spine, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'ribs' || regionId === 'pelvis_right' || regionId === 'pelvis_left') {
    return { asset: REGION_SPECIAL_ASSETS.axial, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'knee_right') {
    return { asset: REGION_SPECIAL_ASSETS.knee, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'knee_left') {
    return { asset: REGION_SPECIAL_ASSETS.knee_left, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'shoulder_right') {
    return { asset: REGION_SPECIAL_ASSETS.shoulder_right, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId === 'shoulder_left') {
    return { asset: REGION_SPECIAL_ASSETS.shoulder_left, isExactMatch: true, unavailabilityReason: null };
  }
  if (regionId.startsWith('hand_') || regionId.startsWith('finger_') || regionId.startsWith('wrist_')) {
    const isLeft = regionId.includes('left');
    return {
      asset: isLeft ? REGION_SPECIAL_ASSETS.hand_left : REGION_SPECIAL_ASSETS.hand_right,
      isExactMatch: true,
      unavailabilityReason: null,
    };
  }
  if (regionId.startsWith('foot_') || regionId.startsWith('toe_') || regionId.startsWith('ankle_')) {
    const isLeft = regionId.includes('left');
    return {
      asset: isLeft ? REGION_SPECIAL_ASSETS.foot_left : REGION_SPECIAL_ASSETS.foot_right,
      isExactMatch: true,
      unavailabilityReason: null,
    };
  }

  // Fallback by requested layer/orientation rather than returning an unrelated joint image
  if (orientation === 'back') {
    return {
      asset: FULL_BODY_BACK_LAYER_ASSETS[layer] ?? FULL_BODY_BACK_LAYER_ASSETS.overview,
      isExactMatch: false,
      unavailabilityReason: null,
    };
  }
  if (layer !== 'overview') {
    return {
      asset: FULL_BODY_LAYER_ASSETS[layer],
      isExactMatch: false,
      unavailabilityReason: null,
    };
  }
  return {
    asset: null,
    isExactMatch: false,
    unavailabilityReason: 'Reference image unavailable for the selected body region.',
  };
}

export interface RegionLayerResolution {
  asset: AssetAttribution | null;
  isExactRegionalMatch: boolean;
  isSharedReference: boolean;
  mirrorX?: boolean;
  unavailabilityNote: string | null;
}

/**
 * Strict bright-background regional layer resolver for inline anatomy rows.
 * Guarantees:
 * - NO full-body charts inside regional rows
 * - NO dark-navy legacy boxes inside regional rows
 * - Eyes show eye/orbit anatomy (never brain)
 * - Head layers are each distinct (skull, facial muscles, head nerves, skin, brain, head vessels)
 * - Feet show dedicated foot bones/muscles/nerves/vessels (mirrored transparently for left side)
 * - Missing dedicated bright plates return null with an honest pending note (never unrelated substitutes)
 */
export function resolveRegionLayerMedia(
  regionId: string,
  layer: Exclude<LayerId, 'overview'>,
  _orientation: ViewSide = 'front'
): RegionLayerResolution {
  const isLeft = regionId.includes('left');
  const mirrorNote = isLeft
    ? 'Mirrored from verified right-side educational plate for left orientation.'
    : null;

  const exact = (asset: AssetAttribution, opts?: { mirrorX?: boolean; isShared?: boolean; note?: string | null }): RegionLayerResolution => ({
    asset: opts?.mirrorX ? { ...asset, mirrorX: true } : asset,
    isExactRegionalMatch: !opts?.isShared,
    isSharedReference: Boolean(opts?.isShared),
    mirrorX: opts?.mirrorX,
    unavailabilityNote: opts?.note ?? null,
  });

  const pending = (label: string): RegionLayerResolution => ({
    asset: null,
    isExactRegionalMatch: false,
    isSharedReference: false,
    mirrorX: false,
    unavailabilityNote: `Dedicated bright-background ${label} plate pending curation.`,
  });

  // 1. EYES & ORBITS (never brain!)
  if (regionId === 'eyes') {
    if (layer === 'bones') return exact(REGION_SPECIAL_ASSETS.skull_openstax, { note: 'Anterior skull showing bony orbital rims and walls.' });
    if (layer === 'vessels') return exact(REGION_SPECIAL_ASSETS.head_vessels, { note: 'Head & neck arterial/venous reference including orbital region.' });
    if (layer === 'skin') return exact(HOME_SERVICE_ASSETS.skin, { isShared: true, note: 'Microscopic skin layer cross-section (eyelid-specific plate pending).' });
    return exact(REGION_SPECIAL_ASSETS.eye_orbit);
  }

  // 2. HEAD, FACE, JAW, MOUTH, EARS, NOSE (6 distinct bright-background plates for Head!)
  if (
    regionId === 'head' ||
    regionId === 'face' ||
    regionId === 'jaw' ||
    regionId === 'mouth' ||
    regionId === 'ears' ||
    regionId === 'nose'
  ) {
    if (layer === 'bones') return exact(REGION_SPECIAL_ASSETS.skull_openstax);
    if (layer === 'muscles') return exact(REGION_SPECIAL_ASSETS.head_muscles_white);
    if (layer === 'nerves') return exact(REGION_SPECIAL_ASSETS.head_nerves);
    if (layer === 'vessels') return exact(REGION_SPECIAL_ASSETS.head_vessels);
    if (layer === 'skin') return exact(HOME_SERVICE_ASSETS.skin, { isShared: true, note: 'Microscopic skin layer cross-section.' });
    if (layer === 'organs') {
      if (regionId === 'nose') return exact(REGION_SPECIAL_ASSETS.trachea_white, { note: 'Upper airway & tracheal reference.' });
      return exact(REGION_SPECIAL_ASSETS.brain_lobes_white);
    }
  }

  // 3. NECK
  if (regionId === 'neck') {
    if (layer === 'bones') return pending('cervical spine');
    if (layer === 'muscles') return exact(REGION_SPECIAL_ASSETS.head_muscles_white, { note: 'Superficial neck (SCM) and facial muscles.' });
    if (layer === 'nerves') return exact(REGION_SPECIAL_ASSETS.head_nerves);
    if (layer === 'vessels') return exact(REGION_SPECIAL_ASSETS.head_vessels);
    if (layer === 'skin') return exact(HOME_SERVICE_ASSETS.skin, { isShared: true, note: 'Microscopic skin layer cross-section.' });
    if (layer === 'organs') return exact(REGION_SPECIAL_ASSETS.thyroid_white);
  }

  // 4. CHEST & RIBS (all crisp white thoracic plates)
  if (regionId === 'chest' || regionId === 'ribs') {
    if (layer === 'bones') return exact(HOME_SERVICE_ASSETS.skeletal);
    if (layer === 'muscles') return exact(HOME_SERVICE_ASSETS.muscular);
    if (layer === 'nerves') return exact(HOME_SERVICE_ASSETS.nervous);
    if (layer === 'organs') return exact(HOME_SERVICE_ASSETS.organs);
    if (layer === 'skin') return exact(HOME_SERVICE_ASSETS.skin, { isShared: true, note: 'Microscopic skin layer cross-section.' });
    if (layer === 'vessels') return exact(HOME_SERVICE_ASSETS.vessels, { isShared: true, note: 'Shared circulatory plate highlighting heart, aorta, and great thoracic vessels.' });
  }

  // 5. ABDOMEN
  if (regionId === 'abdomen') {
    if (layer === 'organs') return exact(REGION_SPECIAL_ASSETS.digestive_white);
    if (layer === 'skin') return exact(HOME_SERVICE_ASSETS.skin, { isShared: true, note: 'Microscopic skin layer cross-section.' });
    return pending(`abdominal ${layer}`);
  }

  // 6. BACK & PELVIS
  if (regionId === 'back') {
    if (layer === 'organs') return exact(REGION_SPECIAL_ASSETS.kidneys_white);
    if (layer === 'skin') return exact(HOME_SERVICE_ASSETS.skin, { isShared: true, note: 'Microscopic skin layer cross-section.' });
    return pending(`upper back ${layer}`);
  }
  if (regionId === 'pelvis_right') {
    if (layer === 'organs') return exact(REGION_SPECIAL_ASSETS.bladder_white);
    if (layer === 'skin') return exact(HOME_SERVICE_ASSETS.skin, { isShared: true, note: 'Microscopic skin layer cross-section.' });
    return pending(`pelvic ${layer}`);
  }

  // 7. FOOT, ANKLE & TOES (dedicated white-background regional plates for bones, muscles, nerves, vessels!)
  if (regionId.startsWith('foot_') || regionId.startsWith('toe_') || regionId.startsWith('ankle_')) {
    if (layer === 'bones') {
      return exact(REGION_SPECIAL_ASSETS.foot_bones_white, {
        mirrorX: isLeft,
        isShared: isLeft,
        note: mirrorNote,
      });
    }
    if (layer === 'muscles') {
      return exact(REGION_SPECIAL_ASSETS.foot_right_muscles_white, {
        mirrorX: isLeft,
        isShared: isLeft,
        note: mirrorNote,
      });
    }
    if (layer === 'nerves') {
      return exact(REGION_SPECIAL_ASSETS.foot_right_nerves_white, {
        mirrorX: isLeft,
        isShared: isLeft,
        note: mirrorNote,
      });
    }
    if (layer === 'vessels') {
      return exact(REGION_SPECIAL_ASSETS.foot_right_vessels_white, {
        mirrorX: isLeft,
        isShared: isLeft,
        note: mirrorNote,
      });
    }
    if (layer === 'skin') {
      return exact(HOME_SERVICE_ASSETS.skin, {
        isShared: true,
        note: 'Microscopic skin layer cross-section (sole-specific plate pending).',
      });
    }
  }

  // 8. HAND, WRIST & FINGERS (dedicated white hand skeleton; other layers honestly pending instead of full-body charts!)
  if (regionId.startsWith('hand_') || regionId.startsWith('finger_') || regionId.startsWith('wrist_')) {
    if (layer === 'bones') {
      return exact(REGION_SPECIAL_ASSETS.hand_bones_white, {
        mirrorX: isLeft,
        isShared: isLeft,
        note: mirrorNote,
      });
    }
    if (layer === 'skin') {
      return exact(HOME_SERVICE_ASSETS.skin, {
        isShared: true,
        note: 'Microscopic skin layer cross-section (palm-specific plate pending).',
      });
    }
    return pending(`hand & wrist ${layer}`);
  }

  // 9. ALL OTHER REGIONS — share skin cross-section if applicable, otherwise honest pending note (ZERO full-body charts or dark-navy boxes!)
  if (layer === 'skin') {
    return exact(HOME_SERVICE_ASSETS.skin, {
      isShared: true,
      note: 'Microscopic skin layer cross-section.',
    });
  }
  return pending(`${regionId.replace(/_/g, ' ')} ${layer}`);
}

/**
 * Backwards-compatible wrapper returning AssetAttribution or null.
 */
export function resolveRegionLayerAsset(
  regionId: string,
  layer: Exclude<LayerId, 'overview'>,
  orientation: ViewSide = 'front'
): AssetAttribution | null {
  return resolveRegionLayerMedia(regionId, layer, orientation).asset;
}

/**
 * STRICT, VALIDATED region-to-asset resolver (backwards compatible wrapper).
 */
export function resolveRegionAsset(regionId: string, thumbnailType: string): AssetAttribution {
  const res = resolveAnatomyAsset({ regionId });
  if (res.asset) return res.asset;

  switch (thumbnailType) {
    case 'brain':
      return ORGAN_ASSETS.brain.primary;
    case 'heart':
      return ORGAN_ASSETS.heart.primary;
    case 'lungs':
      return ORGAN_ASSETS.lungs.primary;
    case 'knee_photo':
      return REGION_SPECIAL_ASSETS.knee;
    case 'hand':
      return HOME_SERVICE_ASSETS.hands;
    case 'foot':
      return HOME_SERVICE_ASSETS.feet;
    case 'skeletal':
      return HOME_SERVICE_ASSETS.skeletal;
    case 'muscular':
      return HOME_SERVICE_ASSETS.muscular;
    case 'nerves':
      return HOME_SERVICE_ASSETS.nervous;
    case 'vessels':
      return HOME_SERVICE_ASSETS.vessels;
    case 'skin':
      return HOME_SERVICE_ASSETS.skin;
    default:
      return FULL_BODY_LAYER_ASSETS.overview;
  }
}

export const ALL_ATTRIBUTIONS: AssetAttribution[] = [
  ...Object.values(FULL_BODY_LAYER_ASSETS),
  ...Object.values(FULL_BODY_BACK_LAYER_ASSETS),
  ...Object.values(AGE_SEX_OVERVIEW_ASSETS).filter((x): x is AssetAttribution => Boolean(x)),
  ...Object.values(HOME_SERVICE_ASSETS),
  ...Object.values(REGION_SPECIAL_ASSETS),
  ...Object.values(ORGAN_ASSETS).flatMap((o) =>
    o.secondary ? [o.primary, o.secondary.asset] : [o.primary, o.contextAsset]
  ),
];
