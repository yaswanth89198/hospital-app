export type AgeGroupId =
  | 'early_childhood'
  | 'childhood'
  | 'teenager'
  | 'young_adult'
  | 'middle_adult'
  | 'older_adult'
  | 'advanced_older_adult';

export type LegacyAgeGroupId = 'child' | 'teen' | 'adult' | 'older_adult';
export type BodyModelId = 'male' | 'female';
export type ChestStructureId = 'heart' | 'lungs' | 'chest_wall';

export interface AgeGroupOption {
  id: AgeGroupId;
  label: string;
  range: string;
}

export const AGE_GROUP_OPTIONS: AgeGroupOption[] = [
  { id: 'early_childhood', label: 'Early Childhood', range: '2–5 years' },
  { id: 'childhood', label: 'Childhood', range: '6–12 years' },
  { id: 'teenager', label: 'Teenager', range: '13–17 years' },
  { id: 'young_adult', label: 'Young Adult', range: '18–39 years' },
  { id: 'middle_adult', label: 'Middle-aged Adult', range: '40–59 years' },
  { id: 'older_adult', label: 'Older Adult', range: '60–74 years' },
  { id: 'advanced_older_adult', label: 'Advanced Older Adult', range: '75+ years' },
];

export interface BodyModelOption {
  id: BodyModelId;
  label: string;
}

export const BODY_MODEL_OPTIONS: BodyModelOption[] = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];

export interface StructureTabContent {
  id: string;
  label: string;
  title: string;
  summary: string;
  items: string[];
  functionText: string;
  imageSrc?: string;
  imageAlt?: string;
  isDarkBg?: boolean;
  note?: string;
}

/**
 * Structure-specific tabs strictly matching the selected organ or anatomical structure.
 * Notice: Heart NEVER shows a Bones tab; Lungs NEVER show Bone tabs; Chest Wall shows
 * Ribs, Sternum, Muscles, Nerves, Vessels.
 */
export const HEART_STRUCTURE_TABS: StructureTabContent[] = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'Heart — Four-Chamber Muscular Pump',
    summary:
      'Located in the middle mediastinum behind the sternum, slightly left of midline. Continuously pumps blood through both pulmonary and systemic circuits.',
    items: ['Apex (left 5th intercostal space)', 'Base (superior great vessels)', 'Right & left borders', 'Diaphragmatic surface'],
    functionText: 'Maintains continuous oxygenation and nutrient delivery across every organ system.',
    imageSrc: '/src/assets/images/organ_heart_cutaway_1797784208741.jpg',
    imageAlt: 'Internal cutaway of the human heart showing four chambers and valves',
    isDarkBg: true,
  },
  {
    id: 'chambers',
    label: 'Chambers',
    title: 'Four Cardiac Chambers',
    summary:
      'Two upper receiving chambers (atria) and two thick-walled lower pumping chambers (ventricles) separated by the interatrial and interventricular septa.',
    items: ['Right atrium (receives vena cavae)', 'Right ventricle (pumps to lungs)', 'Left atrium (receives pulmonary veins)', 'Left ventricle (thickest wall, systemic pump)'],
    functionText: 'Prevents mixing of deoxygenated and oxygenated blood while generating pressure gradients.',
    imageSrc: '/src/assets/images/organ_heart_cutaway_1797784208741.jpg',
    imageAlt: 'Heart cutaway showing right and left atria and ventricles',
    isDarkBg: true,
  },
  {
    id: 'valves',
    label: 'Valves',
    title: 'Four One-Way Heart Valves',
    summary:
      'Two atrioventricular valves and two semilunar valves ensure blood flows strictly forward with each cardiac cycle.',
    items: ['Tricuspid valve (right AV)', 'Pulmonary valve (right semilunar)', 'Mitral / bicuspid valve (left AV)', 'Aortic valve (left semilunar)'],
    functionText: 'Opens with forward pressure and closes tightly to prevent backflow (lub-dub sounds).',
    imageSrc: '/src/assets/images/organ_heart_cutaway_1797784208741.jpg',
    imageAlt: 'Heart valve plane showing tricuspid, mitral, pulmonary, and aortic valves',
    isDarkBg: true,
  },
  {
    id: 'heart_wall',
    label: 'Heart Wall',
    title: 'Pericardium & Three Wall Layers',
    summary:
      'The heart sits inside the protective pericardial sac; its wall contains three distinct tissue layers from outer to inner surface.',
    items: ['Fibrous & serous pericardium', 'Epicardium (outer visceral layer)', 'Myocardium (contractile cardiac muscle)', 'Endocardium (smooth inner lining)'],
    functionText: 'Protects against friction, drives rhythmic contraction, and provides a non-thrombotic lining.',
    imageSrc: '/src/assets/images/organ_heart_external_1797784209323.jpg',
    imageAlt: 'External surface of the human heart showing epicardium and coronary vessels',
    isDarkBg: true,
  },
  {
    id: 'blood_vessels',
    label: 'Blood Vessels',
    title: 'Great Vessels & Coronary Supply',
    summary:
      'Large inlet/outlet vessels move whole-body blood, while right and left coronary arteries nourish the myocardium itself.',
    items: ['Aorta & aortic arch', 'Superior & inferior vena cavae', 'Pulmonary trunk & pulmonary veins', 'Right & left coronary arteries & coronary sinus'],
    functionText: 'Feeds systemic and pulmonary circulation while supplying oxygen-rich blood to heart muscle.',
    imageSrc: '/src/assets/images/organ_heart_external_1797784209323.jpg',
    imageAlt: 'External coronary arteries and great vessels of the human heart',
    isDarkBg: true,
  },
  {
    id: 'conduction',
    label: 'Conduction System',
    title: 'Electrical Conduction Pathway',
    summary:
      'Specialized autorhythmic cardiac cells coordinate each heartbeat without waiting for conscious signals.',
    items: ['Sinoatrial (SA) node — natural pacemaker', 'Atrioventricular (AV) node — brief delay', 'Bundle of His & left/right bundle branches', 'Purkinje fiber network through ventricles'],
    functionText: 'Synchronizes atrial emptying before ventricular contraction for efficient output.',
    imageSrc: '/src/assets/images/organ_heart_cutaway_1797784208741.jpg',
    imageAlt: 'Internal heart cutaway illustrating conduction chambers',
    isDarkBg: true,
  },
];

export const LUNGS_STRUCTURE_TABS: StructureTabContent[] = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'Lungs — Paired Respiratory Organs',
    summary:
      'Spongy elastic organs occupying most of the thoracic cavity on either side of the mediastinum, resting on the diaphragm.',
    items: ['Apex (above first rib)', 'Base (concave on diaphragm)', 'Costal & mediastinal surfaces', 'Cardiac notch (left lung)'],
    functionText: 'Exchanges inhaled oxygen for exhaled carbon dioxide across millions of alveoli.',
    imageSrc: '/src/assets/images/organ_lungs_cutaway_1797784210116.jpg',
    imageAlt: 'Gross and bronchial tree cutaway of the human lungs',
    isDarkBg: true,
  },
  {
    id: 'lobes',
    label: 'Lobes',
    title: 'Pulmonary Lobes & Fissures',
    summary:
      'The right lung is shorter and wider with three lobes; the left lung is slightly narrower with two lobes to make room for the heart.',
    items: ['Right superior, middle & inferior lobes', 'Right horizontal & oblique fissures', 'Left superior & inferior lobes', 'Left oblique fissure & lingula'],
    functionText: 'Organizes independent bronchopulmonary segments for resilient ventilation.',
    imageSrc: '/src/assets/images/organ_lungs_cutaway_1797784210116.jpg',
    imageAlt: 'Human lungs showing three right lobes and two left lobes',
    isDarkBg: true,
  },
  {
    id: 'airways',
    label: 'Airways',
    title: 'Trachea & Bronchial Tree',
    summary:
      'Air travels down the trachea, divides at the carina into primary bronchi, then branches progressively into narrower bronchioles.',
    items: ['Trachea & carina ridge', 'Right & left main (primary) bronchi', 'Lobar (secondary) & segmental (tertiary) bronchi', 'Terminal & respiratory bronchioles'],
    functionText: 'Filters, warms, humidifies, and conducts air smoothly to gas-exchange zones.',
    imageSrc: '/src/assets/images/organ_trachea_cutaway_1797784265804.jpg',
    imageAlt: 'Trachea and primary bronchi airway cutaway',
    isDarkBg: true,
  },
  {
    id: 'alveoli',
    label: 'Alveoli',
    title: 'Alveolar Sacs & Gas Exchange',
    summary:
      'Microscopic thin-walled air sacs wrapped in pulmonary capillaries create an enormous moist surface area for diffusion.',
    items: ['Type I alveolar cells (gas diffusion)', 'Type II cells (surfactant production)', 'Alveolar macrophages (defense)', 'Pulmonary capillary bed'],
    functionText: 'Allows oxygen to enter hemoglobin and carbon dioxide to exit during each breath.',
    imageSrc: '/src/assets/images/organ_lungs_alveoli_1797784210720.jpg',
    imageAlt: 'Magnified cutaway of lung alveoli and capillary network',
    isDarkBg: true,
  },
  {
    id: 'pleura',
    label: 'Pleura',
    title: 'Pleural Membranes & Cavity',
    summary:
      'A double-layered serous membrane surrounds each lung, holding a thin film of lubricating pleural fluid under slight negative pressure.',
    items: ['Visceral pleura (adheres to lung)', 'Parietal pleura (lines chest wall & diaphragm)', 'Pleural fluid film', 'Costodiaphragmatic recess'],
    functionText: 'Lets lungs glide smoothly during breathing and couples lung expansion to chest wall movement.',
    imageSrc: '/src/assets/images/organ_lungs_cutaway_1797784210116.jpg',
    imageAlt: 'Outer pleural surface surrounding the lungs',
    isDarkBg: true,
  },
  {
    id: 'blood_supply',
    label: 'Blood Supply',
    title: 'Dual Pulmonary & Bronchial Circulation',
    summary:
      'Lungs receive both deoxygenated blood for gas exchange via pulmonary arteries and oxygenated tissue supply via bronchial arteries.',
    items: ['Pulmonary arteries (deoxygenated from right ventricle)', 'Pulmonary veins (oxygenated to left atrium)', 'Bronchial arteries (nourish airways)', 'Pulmonary lymphatics & hilar nodes'],
    functionText: 'Re-oxygenates venous return while sustaining bronchial wall tissue health.',
    imageSrc: '/src/assets/images/organ_lungs_alveoli_1797784210720.jpg',
    imageAlt: 'Red and blue pulmonary capillary mesh around lung alveoli',
    isDarkBg: true,
  },
];

export const CHEST_WALL_STRUCTURE_TABS: StructureTabContent[] = [
  {
    id: 'ribs',
    label: 'Ribs',
    title: 'Thoracic Rib Cage (Typically 12 Pairs)',
    summary:
      'Curved flat bones wrapping from thoracic vertebrae toward the anterior chest wall. Exact count can rarely vary (e.g., cervical or lumbar rib variants).',
    items: ['True ribs (1–7, direct costal cartilage)', 'False ribs (8–10, shared costal arch)', 'Floating ribs (11–12, free anterior ends)', 'Costal cartilages (flexible hyaline cartilage)'],
    functionText: 'Shields heart, lungs, and upper abdominal organs while swinging outward during inhalation.',
    imageSrc: '/src/assets/images/service_skeletal_card_1797673790548.jpg',
    imageAlt: 'Thoracic ribcage showing ribs, sternum, clavicles, and thoracic spine',
    isDarkBg: false,
  },
  {
    id: 'sternum',
    label: 'Sternum',
    title: 'Sternum (Breastbone)',
    summary:
      'Flat midline bone uniting the anterior rib cage and supporting the clavicles at the sternoclavicular joints.',
    items: ['Manubrium (superior, jugular notch)', 'Sternal angle (landmark for 2nd rib)', 'Body of sternum (gladiolus)', 'Xiphoid process (inferior cartilage tip)'],
    functionText: 'Provides central anterior armor for mediastinal structures and anchors chest muscles.',
    imageSrc: '/src/assets/images/service_skeletal_card_1797673790548.jpg',
    imageAlt: 'Anterior midline sternum and attached costal cartilages',
    isDarkBg: false,
  },
  {
    id: 'muscles',
    label: 'Muscles',
    title: 'Chest Wall & Respiratory Muscles',
    summary:
      'Superficial muscles move the shoulder girdle while intercostal layers and the diaphragm drive ventilation.',
    items: ['Pectoralis major & minor', 'External, internal & innermost intercostals', 'Serratus anterior', 'Thoracic diaphragm (primary breathing dome)'],
    functionText: 'Expands and compresses thoracic volume while enabling arm pushing and reaching.',
    imageSrc: '/src/assets/images/service_muscular_card_1797673792481.jpg',
    imageAlt: 'Chest, shoulder, and pectoral musculature plate',
    isDarkBg: false,
  },
  {
    id: 'nerves',
    label: 'Nerves',
    title: 'Chest Wall Innervation',
    summary:
      'Paired spinal thoracic nerves travel smoothly along the inferior groove of each rib to supply skin and intercostal muscles.',
    items: ['Intercostal nerves (T1–T11)', 'Subcostal nerve (T12)', 'Phrenic nerve (C3–C5, drives diaphragm)', 'Long thoracic & pectoral nerves'],
    functionText: 'Carries sensation from chest skin/pleura and coordinates rhythmic breathing muscles.',
    imageSrc: '/src/assets/images/service_nervous_card_1797781125475.jpg',
    imageAlt: 'Thoracic spinal cord and brachial plexus nerve branches over ribcage',
    isDarkBg: false,
  },
  {
    id: 'vessels',
    label: 'Vessels',
    title: 'Chest Wall Blood Vessels',
    summary:
      'Internal thoracic and posterior intercostal arteries form a rich collateral loop around each rib space.',
    items: ['Internal thoracic (mammary) arteries & veins', 'Anterior & posterior intercostal vessels', 'Subclavian & axillary vessels', 'Azygos & hemiazygos venous system'],
    functionText: 'Supplies thoracic wall muscles, ribs, and skin while draining back to the vena cavae.',
    imageSrc: '/src/assets/images/service_vessels_card_1797781126701.jpg',
    imageAlt: 'Thoracic arteries and veins branching across the chest wall',
    isDarkBg: false,
  },
];

export const ORGAN_SPECIFIC_TABS: Record<string, StructureTabContent[]> = {
  heart: HEART_STRUCTURE_TABS,
  lungs: LUNGS_STRUCTURE_TABS,
  brain: [
    {
      id: 'overview',
      label: 'Overview',
      title: 'Brain — Central Command',
      summary: 'Protected inside the cranial vault and three meninges, coordinating thought, senses, balance, and vital autonomic rhythms.',
      items: ['Cerebrum (paired hemispheres)', 'Cerebellum (balance & coordination)', 'Brainstem (midbrain, pons, medulla)', 'Meninges & CSF cushion'],
      functionText: 'Integrates sensory signals, generates movement, cognition, memory, and life-sustaining control.',
      imageSrc: '/src/assets/images/organ_brain_realistic_1797781125011.jpg',
      imageAlt: 'External lateral view of the human brain',
      isDarkBg: true,
    },
    {
      id: 'lobes',
      label: 'Lobes',
      title: 'Cerebral Lobes',
      summary: 'Each cerebral hemisphere is divided into four major surface lobes plus the deep insular cortex.',
      items: ['Frontal lobe (planning, motor, speech)', 'Parietal lobe (touch & spatial awareness)', 'Temporal lobe (hearing & memory)', 'Occipital lobe (visual processing)'],
      functionText: 'Specializes cortical processing across movement, sensation, language, and vision.',
      imageSrc: '/src/assets/images/organ_brain_realistic_1797781125011.jpg',
      imageAlt: 'Lateral cerebral lobes of the human brain',
      isDarkBg: true,
    },
    {
      id: 'internal',
      label: 'Deep Structures',
      title: 'Corpus Callosum, Ventricles & Thalamus',
      summary: 'Mid-sagittal cutaway reveals white-matter bridges, fluid-filled ventricles, and relay nuclei.',
      items: ['Corpus callosum', 'Lateral, third & fourth ventricles', 'Thalamus & hypothalamus', 'Pituitary gland & pineal gland'],
      functionText: 'Links hemispheres, circulates cerebrospinal fluid, relays senses, and balances hormones.',
      imageSrc: '/src/assets/images/organ_brain_cutaway_1797784207658.jpg',
      imageAlt: 'Mid-sagittal cutaway of the human brain',
      isDarkBg: true,
    },
    {
      id: 'blood_supply',
      label: 'Blood Supply',
      title: 'Cerebral Arteries & Circle of Willis',
      summary: 'Internal carotid and vertebral arteries unite at the skull base to provide redundant brain perfusion.',
      items: ['Internal carotid arteries', 'Vertebral & basilar arteries', 'Anterior, middle & posterior cerebral arteries', 'Dural venous sinuses'],
      functionText: 'Delivers continuous oxygen and glucose to highly metabolically active neural tissue.',
      imageSrc: '/src/assets/images/organ_brain_cutaway_1797784207658.jpg',
      imageAlt: 'Deep brain cutaway context',
      isDarkBg: true,
    },
  ],
  kidneys: [
    {
      id: 'overview',
      label: 'Overview',
      title: 'Kidneys — Renal Filtration Organs',
      summary: 'Bean-shaped retroperitoneal organs flanking the upper lumbar spine (right sits slightly lower under the liver).',
      items: ['Fibrous renal capsule', 'Renal cortex', 'Renal medulla', 'Renal hilum & ureter'],
      functionText: 'Filters waste products, balances electrolytes and water, and helps regulate blood pressure.',
      imageSrc: '/src/assets/images/organ_kidneys_cutaway_1797784236810.jpg',
      imageAlt: 'Coronal cutaway of human kidneys',
      isDarkBg: true,
    },
    {
      id: 'nephron',
      label: 'Cortex & Medulla',
      title: 'Renal Cortex & Pyramids',
      summary: 'Outer cortex houses roughly one million nephrons; inner medullary pyramids concentrate urine.',
      items: ['Glomeruli & Bowman capsules', 'Renal tubules & loops of Henle', 'Renal pyramids & papillae', 'Renal columns'],
      functionText: 'Selectively filters plasma and reabsorbs vital glucose, water, and salts.',
      imageSrc: '/src/assets/images/organ_kidneys_cutaway_1797784236810.jpg',
      imageAlt: 'Kidney cortex and medullary pyramids',
      isDarkBg: true,
    },
    {
      id: 'drainage',
      label: 'Calyces & Ureter',
      title: 'Collecting System',
      summary: 'Filtered urine funnels from pyramid tips into minor calyces, major calyces, renal pelvis, and ureter.',
      items: ['Minor & major calyces', 'Renal pelvis', 'Ureteropelvic junction', 'Muscular ureter to bladder'],
      functionText: 'Moves urine continuously toward the urinary bladder via smooth-muscle peristalsis.',
      imageSrc: '/src/assets/images/organ_kidneys_cutaway_1797784236810.jpg',
      imageAlt: 'Renal pelvis and ureter drainage pathway',
      isDarkBg: true,
    },
  ],
  liver: [
    {
      id: 'overview',
      label: 'Overview',
      title: 'Liver — Largest Internal Gland',
      summary: 'Wedge-shaped organ under the right diaphragm with rich metabolic, synthetic, and bile-producing roles.',
      items: ['Right & left anatomical lobes', 'Falciform ligament', 'Gallbladder fossa', 'Porta hepatis'],
      functionText: 'Processes absorbed nutrients, detoxifies substances, synthesizes clotting proteins, and makes bile.',
      imageSrc: '/src/assets/images/organ_liver_cutaway_1797784212446.jpg',
      imageAlt: 'Anterior-inferior liver view showing lobes and ducts',
      isDarkBg: true,
    },
    {
      id: 'ducts',
      label: 'Bile Ducts & Gallbladder',
      title: 'Hepatobiliary Tree',
      summary: 'Bile flows from liver lobules through hepatic ducts into the gallbladder for storage and concentration.',
      items: ['Right & left hepatic ducts', 'Common hepatic duct', 'Cystic duct & gallbladder', 'Common bile duct'],
      functionText: 'Releases bile into the duodenum to emulsify dietary fats during digestion.',
      imageSrc: '/src/assets/images/organ_liver_cutaway_1797784212446.jpg',
      imageAlt: 'Gallbladder and bile ducts beneath the liver',
      isDarkBg: true,
    },
    {
      id: 'vessels',
      label: 'Blood Supply',
      title: 'Dual Hepatic Blood Flow',
      summary: 'Uniquely supplied by both the hepatic artery (oxygen) and the portal vein (nutrient-rich digestive blood).',
      items: ['Hepatic portal vein', 'Proper hepatic artery', 'Hepatic veins', 'Inferior vena cava'],
      functionText: 'Filters digestive-tract blood before it enters general systemic circulation.',
      imageSrc: '/src/assets/images/organ_liver_cutaway_1797784212446.jpg',
      imageAlt: 'Portal vein and hepatic artery entering the liver',
      isDarkBg: true,
    },
  ],
  stomach: [
    {
      id: 'overview',
      label: 'Overview',
      title: 'Stomach — Muscular Digestive Sac',
      summary: 'J-shaped organ in the upper left abdomen connecting the esophagus to the duodenum.',
      items: ['Cardia (esophageal junction)', 'Fundus (upper dome)', 'Body (central chamber)', 'Pylorus & pyloric sphincter'],
      functionText: 'Mixes food with acid and enzymes to form chyme before gradual release to the small intestine.',
      imageSrc: '/src/assets/images/organ_stomach_cutaway_1797784236278.jpg',
      imageAlt: 'Internal cutaway of the human stomach',
      isDarkBg: true,
    },
    {
      id: 'wall',
      label: 'Wall & Rugae',
      title: 'Mucosa & Three Muscle Layers',
      summary: 'Distinct oblique, circular, and longitudinal smooth muscle layers churn food while rugae allow expansion.',
      items: ['Gastric mucosal rugae', 'Submucosa', 'Muscularis (3 layers)', 'Serosa'],
      functionText: 'Produces hydrochloric acid, intrinsic factor, and pepsinogen while shielding the wall with mucus.',
      imageSrc: '/src/assets/images/organ_stomach_cutaway_1797784236278.jpg',
      imageAlt: 'Stomach wall muscle layers and mucosal rugae',
      isDarkBg: true,
    },
  ],
};
