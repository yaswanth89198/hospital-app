export type CareRegionGroup =
  | 'head_neck'
  | 'chest'
  | 'back_spine'
  | 'abdomen_pelvis'
  | 'upper_limb'
  | 'hand_finger'
  | 'lower_limb'
  | 'foot_toe';

export type SymptomTagId =
  | 'pain_swelling'
  | 'sprain_stiffness'
  | 'scrape_cut'
  | 'rash_itch'
  | 'tingling_numbness'
  | 'bruise_impact'
  | 'mild_burn'
  | 'fever_ache';

export interface CareSymptomTag {
  id: SymptomTagId;
  label: string;
  illustrationKey: 'musculoskeletal' | 'skin_wound' | 'nerve_compression';
}

export const CARE_SYMPTOM_TAGS: CareSymptomTag[] = [
  { id: 'pain_swelling', label: 'Aching / swelling', illustrationKey: 'musculoskeletal' },
  { id: 'sprain_stiffness', label: 'Twist / stiffness', illustrationKey: 'musculoskeletal' },
  { id: 'bruise_impact', label: 'Bruise / bump', illustrationKey: 'musculoskeletal' },
  { id: 'scrape_cut', label: 'Minor cut / scrape', illustrationKey: 'skin_wound' },
  { id: 'rash_itch', label: 'Rash / itching', illustrationKey: 'skin_wound' },
  { id: 'mild_burn', label: 'Mild surface burn', illustrationKey: 'skin_wound' },
  { id: 'tingling_numbness', label: 'Tingling / numbness', illustrationKey: 'nerve_compression' },
  { id: 'fever_ache', label: 'Fever / body ache', illustrationKey: 'musculoskeletal' },
];

export interface CareRedFlagOption {
  id: string;
  label: string;
  urgentNote: string;
}

export const CARE_RED_FLAGS: CareRedFlagOption[] = [
  {
    id: 'chest_breathing',
    label: 'Severe chest pressure, tightness, or difficulty breathing',
    urgentNote: 'May indicate a serious heart or lung emergency.',
  },
  {
    id: 'uncontrolled_bleeding',
    label: 'Heavy or uncontrolled bleeding that does not stop with pressure',
    urgentNote: 'Requires immediate emergency wound stabilization.',
  },
  {
    id: 'neuro_emergency',
    label: 'Sudden face droop, weakness on one side, confusion, or slurred speech',
    urgentNote: 'Time-critical stroke warning signs.',
  },
  {
    id: 'limb_deformity',
    label: 'Visible bone deformity, exposed bone, or inability to move/bear weight',
    urgentNote: 'Needs urgent imaging (X-ray) and immobilization by clinicians.',
  },
  {
    id: 'severe_allergy',
    label: 'Rapid swelling of lips, tongue, face, or throat after medicine/bite',
    urgentNote: 'Possible severe allergic reaction (anaphylaxis).',
  },
];

export interface CareIllustrationAsset {
  key: 'musculoskeletal' | 'skin_wound' | 'nerve_compression';
  src: string;
  title: string;
  caption: string;
  layerHint: 'bones' | 'skin' | 'nerves';
}

export const CARE_ILLUSTRATIONS: Record<CareIllustrationAsset['key'], CareIllustrationAsset> = {
  musculoskeletal: {
    key: 'musculoskeletal',
    src: '/src/assets/images/care_injury_musculoskeletal_1798030776021.jpg',
    title: 'Joint, Ligament & Bone Alignment Reference',
    caption:
      'Cutaway reference showing bones, articular cartilage, ligaments, and attached muscles. Only X-ray or clinical examination can confirm or rule out a fracture or ligament tear.',
    layerHint: 'bones',
  },
  skin_wound: {
    key: 'skin_wound',
    src: '/src/assets/images/care_injury_skin_wound_1798030774401.jpg',
    title: 'Skin Layers & Superficial Injury Reference',
    caption:
      'Cross-section showing epidermis, dermis, blood capillaries, and nerve endings. Deeper cuts exposing fat/muscle or widening rapidly require clinician evaluation.',
    layerHint: 'skin',
  },
  nerve_compression: {
    key: 'nerve_compression',
    src: '/src/assets/images/care_nerve_compression_1798030776396.jpg',
    title: 'Spinal & Peripheral Nerve Pathways',
    caption:
      'Illustration of nerve roots exiting the spine and branching into the limbs. Persistent numbness, radiating pain, or weakness warrants prompt medical assessment.',
    layerHint: 'nerves',
  },
};

export interface CareGuidanceProfile {
  regionGroup: CareRegionGroup;
  label: string;
  specialist: string;
  secondarySpecialist: string;
  possibleInjuryTypes: string[];
  warningSigns: string[];
  generalCareSteps: string[];
  preferredLayer: 'bones' | 'muscles' | 'nerves' | 'skin' | 'organs' | 'vessels';
}

export const CARE_GUIDANCE_PROFILES: Record<CareRegionGroup, CareGuidanceProfile> = {
  head_neck: {
    regionGroup: 'head_neck',
    label: 'Head & Neck',
    specialist: 'General Medicine / Neurology',
    secondarySpecialist: 'ENT Specialist',
    possibleInjuryTypes: [
      'Tension or postural muscle strain around the neck',
      'Minor scalp bump or superficial abrasion',
      'Sinus/throat irritation or localized lymph node tenderness',
      'Cervical nerve irritation (only assessable clinically)',
    ],
    warningSigns: [
      'Sudden worst-ever headache, confusion, or vomiting after a head bump',
      'Stiff neck with high fever or sensitivity to bright light',
      'Vision changes, slurred speech, or weakness in face/arm/leg',
      'Trouble swallowing or breathing',
    ],
    generalCareSteps: [
      'Rest in a quiet, well-lit room and stay hydrated with clean water.',
      'For minor bumps without red flags, apply a clean cool cloth wrapped in fabric for 10–15 minutes.',
      'Avoid forceful neck cracking or rapid twisting while sore.',
      'Seek prompt evaluation after any significant fall, vehicle impact, or sports collision.',
    ],
    preferredLayer: 'nerves',
  },
  chest: {
    regionGroup: 'chest',
    label: 'Chest & Ribs',
    specialist: 'Emergency Medicine / Cardiology',
    secondarySpecialist: 'Pulmonology',
    possibleInjuryTypes: [
      'Chest-wall muscle strain after coughing, lifting, or exercise',
      'Localized rib bruising from direct impact',
      'Skin rash or surface irritation along the torso',
      'Internal heart or lung concerns (cannot be checked visually)',
    ],
    warningSigns: [
      'Crushing pressure, squeezing, or pain spreading to arm, jaw, or back',
      'Shortness of breath, cold sweats, dizziness, or bluish lips',
      'Coughing up blood or severe sharp pain with each breath',
    ],
    generalCareSteps: [
      'Treat unexplained or sudden chest pressure as an emergency — call 112 (India) immediately.',
      'Stop physical exertion and sit upright calmly while arranging clinical evaluation.',
      'Do not drive yourself to the hospital if you feel dizzy, breathless, or faint.',
    ],
    preferredLayer: 'organs',
  },
  back_spine: {
    regionGroup: 'back_spine',
    label: 'Back & Spine',
    specialist: 'Orthopedics / Spine Specialist',
    secondarySpecialist: 'Physiotherapy / Neurology',
    possibleInjuryTypes: [
      'Acute paraspinal muscle strain or ligament sprain',
      'Postural stiffness from prolonged sitting or lifting',
      'Disc or nerve-root irritation (requires clinical exam/imaging)',
      'Flank discomfort (may relate to kidney/urinary causes)',
    ],
    warningSigns: [
      'New numbness in groin/inner thighs or loss of bladder/bowel control',
      'Progressive leg weakness, foot drop, or shooting pain below the knee',
      'High fever, chills, or severe burning urination with back/flank pain',
      'Pain following a high-energy fall or road accident',
    ],
    generalCareSteps: [
      'Take gentle short walks rather than prolonged strict bed rest unless advised otherwise.',
      'Use a cool pack initially after strain, or gentle warmth for tight stiff muscles.',
      'Practice neutral posture and bend at the hips/knees when lifting.',
      'Arrange an orthopedic or medical review if pain persists beyond a few days.',
    ],
    preferredLayer: 'bones',
  },
  abdomen_pelvis: {
    regionGroup: 'abdomen_pelvis',
    label: 'Abdomen & Pelvis',
    specialist: 'General Medicine / Gastroenterology',
    secondarySpecialist: 'Nephrology / Urology',
    possibleInjuryTypes: [
      'Digestive upset, mild gastritis, or abdominal wall strain',
      'Mild dehydration or viral gastroenteritis',
      'Surface skin irritation or bruising',
      'Organ or urinary conditions (require medical examination)',
    ],
    warningSigns: [
      'Severe, sharp, or worsening right-lower or persistent belly pain',
      'Persistent vomiting, blood in stool/vomit, or rigid swollen abdomen',
      'High fever, yellowing of eyes/skin, or inability to keep fluids down',
      'Severe side/flank pain or trouble passing urine',
    ],
    generalCareSteps: [
      'Sip small amounts of clean water or oral rehydration solution (ORS) frequently.',
      'Avoid heavy, spicy, or oily foods until discomfort settles.',
      'Avoid strong pain relievers (especially NSAIDs) on an empty stomach without medical advice.',
      'Seek prompt hospital care for severe or persistent abdominal pain.',
    ],
    preferredLayer: 'organs',
  },
  upper_limb: {
    regionGroup: 'upper_limb',
    label: 'Shoulder, Arm & Elbow',
    specialist: 'Orthopedics',
    secondarySpecialist: 'Physiotherapy / Sports Medicine',
    possibleInjuryTypes: [
      'Rotator cuff or forearm muscle/tendon strain',
      'Joint ligament sprain or bursitis irritation',
      'Contusion (bruise) or minor abrasion',
      'Possible hairline/unconfirmed fracture or nerve pinch',
    ],
    warningSigns: [
      'Visible shoulder/elbow deformity or sudden loss of movement',
      'Numbness, tingling, or cold/pale hand below the injury',
      'Increasing swelling, redness, warmth, or severe pain at rest',
    ],
    generalCareSteps: [
      'Rest the arm from overhead lifting or repetitive gripping.',
      'Apply a cloth-wrapped cold pack for 15 minutes at a time if mildly swollen.',
      'Gently support the arm in a comfortable position if painful while heading for evaluation.',
      'Note that ordinary photos cannot rule out tendon tears or fractures.',
    ],
    preferredLayer: 'muscles',
  },
  hand_finger: {
    regionGroup: 'hand_finger',
    label: 'Wrist, Hand & Fingers',
    specialist: 'Orthopedics (Hand Specialist)',
    secondarySpecialist: 'Dermatology (for skin rashes/cuts)',
    possibleInjuryTypes: [
      'Minor ligament sprain, jammed finger, or tendon strain',
      'Superficial cut, scrape, blister, or splinter',
      'Contact dermatitis or localized allergic skin rash',
      'Unconfirmed phalanx/scaphoid fracture or median nerve irritation',
    ],
    warningSigns: [
      'Crooked finger, nail-bed crush injury, or inability to bend/straighten',
      'Deep cut over a joint/tendon, heavy bleeding, or loss of fingertip sensation',
      'Spreading redness, pus, throbbing warmth, or fever',
    ],
    generalCareSteps: [
      'Remove rings promptly before swelling increases.',
      'Rinse minor scrapes gently under clean running water and cover with a clean sterile dressing.',
      'Keep an injured hand elevated above heart level to reduce swelling.',
      'Seek orthopedic review for jammed joints that stay swollen or painful.',
    ],
    preferredLayer: 'bones',
  },
  lower_limb: {
    regionGroup: 'lower_limb',
    label: 'Hip, Thigh, Knee & Lower Leg',
    specialist: 'Orthopedics',
    secondarySpecialist: 'Physiotherapy / Vascular Medicine',
    possibleInjuryTypes: [
      'Quadriceps, hamstring, or calf muscle strain',
      'Knee ligament or soft-tissue sprain (unconfirmed without exam)',
      'Skin scrape, bruise, or overuse joint ache',
      'Possible fracture or circulation issue (requires clinical evaluation)',
    ],
    warningSigns: [
      'Inability to bear weight or leg giving way',
      'One-sided calf swelling with warmth, redness, or deep aching',
      'Numb, pale, or cold lower leg/foot after impact',
      'Popping sound with rapid major knee swelling',
    ],
    generalCareSteps: [
      'Pause running, squatting, or heavy weight-bearing activities.',
      'Elevate the leg gently and apply a cloth-wrapped cold pack for 15–20 minutes.',
      'Clean minor surface scrapes thoroughly with clean water and sterile gauze.',
      'Arrange in-person orthopedic evaluation if swelling or limping persists.',
    ],
    preferredLayer: 'bones',
  },
  foot_toe: {
    regionGroup: 'foot_toe',
    label: 'Ankle, Foot & Toes',
    specialist: 'Orthopedics / Podiatry',
    secondarySpecialist: 'Dermatology (for skin/nail concerns)',
    possibleInjuryTypes: [
      'Lateral ankle ligament sprain or plantar soft-tissue strain',
      'Stubbed toe bruising or minor nail irritation',
      'Blister, superficial abrasion, or fungal/contact skin irritation',
      'Unconfirmed stress or avulsion fracture (needs X-ray to assess)',
    ],
    warningSigns: [
      'Inability to take four steps without severe pain',
      'Point tenderness directly over ankle bones or deformed toe',
      'Open wound over the foot in anyone with diabetes or poor circulation',
      'Spreading redness, pus, warmth, or numbness in toes',
    ],
    generalCareSteps: [
      'Unload the foot, sit or lie comfortably, and elevate the ankle above heart level.',
      'Use a cool cloth-wrapped compress for 15–20 minutes to calm early swelling.',
      'Wash minor cuts carefully, pat dry, and protect inside clean open/breathable footwear.',
      'People with diabetes or neuropathy should always have foot wounds inspected by a clinician.',
    ],
    preferredLayer: 'bones',
  },
};

export interface MedicineReferenceItem {
  id: string;
  genericName: string;
  /** Verified active ingredient query for live /api/medicines/match (never assigns a brand automatically) */
  genericMatchName: string;
  dosageFormMatch: string;
  strengthHint?: string;
  classLabel: string;
  prescriptionStatus: 'OTC' | 'Rx' | 'OTC_OR_RX';
  prescriptionLabel: string;
  uses: string;
  sideEffects: string[];
  contraindications: string[];
  allergyWarnings: string;
  relevantTags: SymptomTagId[];
  sourceLabel: string;
  sourceUrl: string;
}

/**
 * Verified generic medicine educational references.
 * NEVER auto-prescribes, NEVER assigns unrelated brand photos, and NEVER reuses generic placeholders.
 */
export const MEDICINE_REFERENCES: MedicineReferenceItem[] = [
  {
    id: 'paracetamol',
    genericName: 'Paracetamol (Acetaminophen)',
    genericMatchName: 'acetaminophen',
    dosageFormMatch: 'tablet',
    strengthHint: '500 mg',
    classLabel: 'Analgesic & Antipyretic',
    prescriptionStatus: 'OTC',
    prescriptionLabel: 'Over-the-Counter (OTC)',
    uses: 'Educational reference for mild-to-moderate pain and fever relief under label guidance.',
    sideEffects: ['Generally well tolerated at label doses', 'Rare skin rash or nausea', 'Severe liver injury if overdosed'],
    contraindications: ['Severe liver disease or acute hepatitis', 'Heavy regular alcohol use', 'Avoid duplicating with other combination cold/pain medicines containing paracetamol'],
    allergyWarnings: 'Do not take if previously allergic to paracetamol/acetaminophen. Check every combination product label.',
    relevantTags: ['pain_swelling', 'sprain_stiffness', 'bruise_impact', 'fever_ache'],
    sourceLabel: 'NHS — Paracetamol',
    sourceUrl: 'https://www.nhs.uk/medicines/paracetamol-for-adults/',
  },
  {
    id: 'ibuprofen',
    genericName: 'Ibuprofen',
    genericMatchName: 'ibuprofen',
    dosageFormMatch: 'tablet',
    strengthHint: '400 mg',
    classLabel: 'Nonsteroidal Anti-Inflammatory (NSAID)',
    prescriptionStatus: 'OTC',
    prescriptionLabel: 'Over-the-Counter (OTC)',
    uses: 'Reference for short-term inflammatory aches, muscle strain, or joint discomfort when clinically appropriate.',
    sideEffects: ['Stomach upset, heartburn, or nausea', 'Dizziness or fluid retention', 'Stomach bleeding or kidney strain with prolonged/high use'],
    contraindications: ['Active stomach ulcer or GI bleeding', 'Chronic kidney disease or severe dehydration', 'Third trimester of pregnancy', 'NSAID-sensitive asthma or severe heart failure'],
    allergyWarnings: 'Avoid if allergic to aspirin, ibuprofen, or any NSAID (hives, wheezing, facial swelling).',
    relevantTags: ['pain_swelling', 'sprain_stiffness', 'bruise_impact'],
    sourceLabel: 'NHS — Ibuprofen',
    sourceUrl: 'https://www.nhs.uk/medicines/ibuprofen-for-adults/',
  },
  {
    id: 'diclofenac_topical',
    genericName: 'Diclofenac (Topical Gel)',
    genericMatchName: 'diclofenac sodium',
    dosageFormMatch: 'gel',
    strengthHint: '1%',
    classLabel: 'Topical Anti-Inflammatory (NSAID)',
    prescriptionStatus: 'OTC_OR_RX',
    prescriptionLabel: 'OTC / Rx (varies by strength & country)',
    uses: 'External-only gel referenced for localized joint or muscle soreness on intact skin.',
    sideEffects: ['Local skin dryness, redness, or mild itching', 'Sun sensitivity on treated area', 'Systemic NSAID side effects if over-applied'],
    contraindications: ['Do not apply to broken, infected, or eczematous skin', 'Avoid combining with oral NSAIDs unless directed by a clinician', 'Caution in kidney disease or late pregnancy'],
    allergyWarnings: 'Do not use if allergic to diclofenac, aspirin, or other NSAIDs. Wash hands after application.',
    relevantTags: ['pain_swelling', 'sprain_stiffness', 'bruise_impact'],
    sourceLabel: 'MedlinePlus — Topical Diclofenac',
    sourceUrl: 'https://medlineplus.gov/druginfo/meds/a611002.html',
  },
  {
    id: 'antiseptic_wash',
    genericName: 'Povidone-Iodine (External Solution)',
    genericMatchName: 'povidone-iodine',
    dosageFormMatch: 'solution',
    strengthHint: '10%',
    classLabel: 'Topical Antiseptic Solution',
    prescriptionStatus: 'OTC',
    prescriptionLabel: 'Over-the-Counter (OTC)',
    uses: 'External-only cleansing reference for minor superficial scrapes or skin preparation.',
    sideEffects: ['Mild temporary stinging on broken skin', 'Temporary skin staining (povidone-iodine)', 'Contact irritation with repeated heavy use'],
    contraindications: ['Never ingest or apply inside deep puncture wounds/eyes', 'Avoid large-area povidone-iodine use in thyroid disorders or pregnancy without advice', 'Seek medical care for animal bites or dirty deep cuts'],
    allergyWarnings: 'Check for iodine allergy before use. Stop immediately if rash or swelling appears.',
    relevantTags: ['scrape_cut', 'mild_burn'],
    sourceLabel: 'NHS — Cuts and grazes',
    sourceUrl: 'https://www.nhs.uk/conditions/cuts-and-grazes/',
  },
  {
    id: 'ors',
    genericName: 'Oral Rehydration Salts (ORS)',
    genericMatchName: 'oral rehydration salts',
    dosageFormMatch: 'powder',
    classLabel: 'Electrolyte & Fluid Replacement',
    prescriptionStatus: 'OTC',
    prescriptionLabel: 'Over-the-Counter (OTC)',
    uses: 'Standard WHO-formula fluid and salt replacement support during mild dehydration, fever, or loose stools.',
    sideEffects: ['Mild nausea if sipped too rapidly', 'Uncommon bloating'],
    contraindications: ['Severe dehydration with confusion or persistent vomiting needs IV hospital care', 'Use clinician guidance in severe kidney disease, heart failure, or salt-restricted diets'],
    allergyWarnings: 'Mix strictly with the exact volume of clean drinking water stated on the packet; avoid adding extra sugar or salt.',
    relevantTags: ['fever_ache'],
    sourceLabel: 'WHO — Oral Rehydration Salts',
    sourceUrl: 'https://www.who.int/publications/i/item/WHO-FCH-CAH-06.1',
  },
  {
    id: 'cetirizine',
    genericName: 'Cetirizine',
    genericMatchName: 'cetirizine hydrochloride',
    dosageFormMatch: 'tablet',
    strengthHint: '10 mg',
    classLabel: 'Second-Generation Antihistamine',
    prescriptionStatus: 'OTC',
    prescriptionLabel: 'Over-the-Counter (OTC)',
    uses: 'Reference for mild allergic itching, hives, or sneezing — never a substitute for emergency anaphylaxis care.',
    sideEffects: ['Mild drowsiness or fatigue in some adults', 'Dry mouth or headache'],
    contraindications: ['Adjustments needed in moderate-to-severe kidney impairment', 'Avoid driving if it causes sleepiness', 'Consult clinician for pregnancy, breastfeeding, or young children'],
    allergyWarnings: 'Do not take if allergic to cetirizine or hydroxyzine. Call 112 immediately for throat swelling or trouble breathing.',
    relevantTags: ['rash_itch'],
    sourceLabel: 'NHS — Cetirizine',
    sourceUrl: 'https://www.nhs.uk/medicines/cetirizine/',
  },
  {
    id: 'hydrocortisone_topical',
    genericName: 'Hydrocortisone 1% (Topical Cream)',
    genericMatchName: 'hydrocortisone',
    dosageFormMatch: 'cream',
    strengthHint: '1%',
    classLabel: 'Mild Topical Corticosteroid',
    prescriptionStatus: 'OTC_OR_RX',
    prescriptionLabel: 'OTC / Rx (varies by strength & area)',
    uses: 'Short-term reference for mild localized itching, insect bites, or simple non-infected rashes.',
    sideEffects: ['Skin thinning with prolonged overuse', 'Mild burning or dryness'],
    contraindications: ['Do NOT use on open wounds, fungal rashes, acne, or spreading skin infections', 'Avoid prolonged use on face, groin, or eyes without medical direction'],
    allergyWarnings: 'Stop and consult a clinician if the rash worsens, spreads, or oozes pus.',
    relevantTags: ['rash_itch'],
    sourceLabel: 'NHS — Hydrocortisone for skin',
    sourceUrl: 'https://www.nhs.uk/medicines/hydrocortisone-for-skin/',
  },
  {
    id: 'mupirocin_topical',
    genericName: 'Mupirocin (Topical Ointment)',
    genericMatchName: 'mupirocin',
    dosageFormMatch: 'ointment',
    strengthHint: '2%',
    classLabel: 'Topical Antibiotic (Reference Only)',
    prescriptionStatus: 'Rx',
    prescriptionLabel: 'Prescription Required (Rx)',
    uses: 'Educational reference only: prescribed by clinicians specifically for certain localized bacterial skin infections.',
    sideEffects: ['Local stinging, itching, or dryness', 'Rare allergic contact dermatitis'],
    contraindications: ['Do not self-start or use leftover antibiotics without clinician diagnosis', 'Ineffective against fungal or viral rashes', 'Overuse contributes to antibiotic resistance'],
    allergyWarnings: 'Requires a licensed medical prescription and allergy review prior to use.',
    relevantTags: ['scrape_cut', 'rash_itch', 'mild_burn'],
    sourceLabel: 'MedlinePlus — Mupirocin Topical',
    sourceUrl: 'https://medlineplus.gov/druginfo/meds/a688006.html',
  },
];

export interface DetectedUrgentSignal {
  id: string;
  label: string;
  urgentNote: string;
}

const URGENT_KEYWORD_RULES: { id: string; pattern: RegExp; label: string; urgentNote: string }[] = [
  {
    id: 'chest_breathing',
    pattern: /\b(chest\s*(pain|pressure|tight|squeez)|can'?t\s*breathe|shortness\s*of\s*breath|difficulty\s*breathing|breathless|gasping|blue\s*lips)\b/i,
    label: 'Reported chest pressure or breathing difficulty',
    urgentNote: 'May indicate a serious heart or lung emergency. Seek immediate emergency care.',
  },
  {
    id: 'uncontrolled_bleeding',
    pattern: /\b(heavy\s*bleed|uncontrolled\s*bleed|won'?t\s*stop\s*bleed|spurting|profuse\s*bleed|severe\s*bleed)\b/i,
    label: 'Reported heavy or uncontrolled bleeding',
    urgentNote: 'Apply firm clean pressure and arrange immediate emergency care.',
  },
  {
    id: 'neuro_emergency',
    pattern: /\b(slurred\s*speech|face\s*droop|stroke|seizure|convulsion|unconscious|fainted|passed\s*out|sudden\s*weakness|sudden\s*confusion|loss\s*of\s*bladder|loss\s*of\s*bowel)\b/i,
    label: 'Reported neurological or loss-of-consciousness symptom',
    urgentNote: 'Time-critical emergency — call 112 immediately.',
  },
  {
    id: 'limb_deformity',
    pattern: /\b(deformit|exposed\s*bone|bone\s*sticking|bent\s*out\s*of\s*shape|can'?t\s*bear\s*weight|cannot\s*bear\s*weight|cannot\s*walk|can'?t\s*move\s*(leg|arm|hand|foot))\b/i,
    label: 'Reported deformity or inability to move/bear weight',
    urgentNote: 'Needs urgent imaging (X-ray) and clinician immobilization.',
  },
  {
    id: 'severe_allergy',
    pattern: /\b(lip\s*swell|tongue\s*swell|throat\s*swell|anaphylax|trouble\s*swallow)\b/i,
    label: 'Reported rapid facial, lip, tongue, or throat swelling',
    urgentNote: 'Possible severe allergic reaction (anaphylaxis). Call 112 immediately.',
  },
  {
    id: 'head_trauma',
    pattern: /\b(severe\s*head\s*(injury|hit|blow|trauma)|vomiting\s*after\s*(head|fall)|worst[\s-]*ever\s*headache)\b/i,
    label: 'Reported severe head injury or sudden severe headache',
    urgentNote: 'Requires immediate emergency medical evaluation.',
  },
];

/**
 * Context-specific urgent symptom check run ONLY against what the user actually entered.
 * Replaces the permanent emergency checkbox checklist.
 */
export function detectUrgentSymptoms(customText: string): DetectedUrgentSignal[] {
  const clean = customText.trim();
  if (!clean) return [];
  return URGENT_KEYWORD_RULES.filter((rule) => rule.pattern.test(clean)).map((r) => ({
    id: r.id,
    label: r.label,
    urgentNote: r.urgentNote,
  }));
}

export function classifyCareRegionGroup(regionId: string): CareRegionGroup {
  const r = regionId.toLowerCase();
  if (/(head|skull|face|eye|ear|nose|mouth|jaw|neck|throat|brain|thyroid|larynx)/.test(r)) {
    return 'head_neck';
  }
  if (/(chest|thorax|sternum|rib|breast|heart|lung|trachea)/.test(r)) {
    return 'chest';
  }
  if (/(back|spine|scapula|lumbar|cervical|sacrum|buttock)/.test(r)) {
    return 'back_spine';
  }
  if (/(abdomen|pelvis|hip_joint|groin|stomach|liver|kidney|spleen|pancreas|intestine|bladder)/.test(r)) {
    return 'abdomen_pelvis';
  }
  if (/(thumb|finger|palm|hand|wrist)/.test(r)) {
    return 'hand_finger';
  }
  if (/(shoulder|arm|elbow|forearm|bicep|tricep|humerus)/.test(r)) {
    return 'upper_limb';
  }
  if (/(toe|foot|ankle|heel|sole|arch)/.test(r)) {
    return 'foot_toe';
  }
  return 'lower_limb';
}

export const QUICK_CARE_REGIONS: { regionId: string; label: string }[] = [
  { regionId: 'knee_right', label: 'Right Knee' },
  { regionId: 'knee_left', label: 'Left Knee' },
  { regionId: 'ankle_right', label: 'Right Ankle' },
  { regionId: 'hand_right', label: 'Right Hand' },
  { regionId: 'shoulder_right', label: 'Shoulder' },
  { regionId: 'back', label: 'Lower / Upper Back' },
  { regionId: 'head', label: 'Head' },
  { regionId: 'chest', label: 'Chest' },
  { regionId: 'abdomen', label: 'Abdomen' },
  { regionId: 'neck', label: 'Neck' },
];
