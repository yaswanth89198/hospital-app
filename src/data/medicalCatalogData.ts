export type MedicalLang = 'en' | 'te';

export type MedicalCategoryId =
  | 'all'
  | 'injections'
  | 'syringes'
  | 'iv_fluids'
  | 'iv_sets'
  | 'iv_cannulas'
  | 'inhalers'
  | 'nebulizers'
  | 'tablets'
  | 'syrups'
  | 'insulin_pens'
  | 'drops'
  | 'topicals'
  | 'vaccines'
  | 'infusion_pumps'
  | 'syringe_pumps'
  | 'oxygen_masks'
  | 'other_equipment';

export interface MedicalCategory {
  id: Exclude<MedicalCategoryId, 'all'>;
  nameEn: string;
  nameTe: string;
  shortEn: string;
  shortTe: string;
  kind: 'medicine' | 'device' | 'mixed';
  defaultSearchQuery?: string;
}

/**
 * Exactly all 17 requested medical categories with English & Telugu labels.
 */
export const MEDICAL_CATEGORIES: MedicalCategory[] = [
  {
    id: 'injections',
    nameEn: 'Injections, vials and ampoules',
    nameTe: 'ఇంజెక్షన్లు, వైల్స్ మరియు యాంపుల్స్',
    shortEn: 'Injections',
    shortTe: 'ఇంజెక్షన్లు',
    kind: 'medicine',
    defaultSearchQuery: 'injection',
  },
  {
    id: 'syringes',
    nameEn: 'Syringes and needles',
    nameTe: 'సిరంజీలు మరియు సూదులు',
    shortEn: 'Syringes',
    shortTe: 'సిరంజీలు',
    kind: 'device',
  },
  {
    id: 'iv_fluids',
    nameEn: 'Saline and IV fluids',
    nameTe: 'సెలైన్ మరియు IV ద్రవాలు',
    shortEn: 'IV Fluids',
    shortTe: 'IV ద్రవాలు',
    kind: 'medicine',
    defaultSearchQuery: 'sodium chloride',
  },
  {
    id: 'iv_sets',
    nameEn: 'IV infusion sets',
    nameTe: 'IV ఇన్ఫ్యూషన్ సెట్స్',
    shortEn: 'IV Sets',
    shortTe: 'IV సెట్స్',
    kind: 'device',
  },
  {
    id: 'iv_cannulas',
    nameEn: 'IV cannulas',
    nameTe: 'IV కాన్యులాలు',
    shortEn: 'IV Cannulas',
    shortTe: 'కాన్యులాలు',
    kind: 'device',
  },
  {
    id: 'inhalers',
    nameEn: 'Inhalers and spacers',
    nameTe: 'ఇన్‌హేలర్లు మరియు స్పేసర్లు',
    shortEn: 'Inhalers',
    shortTe: 'ఇన్‌హేలర్లు',
    kind: 'mixed',
    defaultSearchQuery: 'albuterol',
  },
  {
    id: 'nebulizers',
    nameEn: 'Nebulizers',
    nameTe: 'నెబ్యులైజర్లు',
    shortEn: 'Nebulizers',
    shortTe: 'నెబ్యులైజర్లు',
    kind: 'device',
  },
  {
    id: 'tablets',
    nameEn: 'Tablets and capsules',
    nameTe: 'టాబ్లెట్లు మరియు క్యాప్సూల్స్',
    shortEn: 'Tablets',
    shortTe: 'టాబ్లెట్లు',
    kind: 'medicine',
    defaultSearchQuery: 'amoxicillin',
  },
  {
    id: 'syrups',
    nameEn: 'Syrups and oral medicines',
    nameTe: 'సిరప్‌లు మరియు నోటి ద్వారా తీసుకునే మందులు',
    shortEn: 'Syrups',
    shortTe: 'సిరప్‌లు',
    kind: 'medicine',
    defaultSearchQuery: 'acetaminophen oral suspension',
  },
  {
    id: 'insulin_pens',
    nameEn: 'Insulin pens and delivery devices',
    nameTe: 'ఇన్సులిన్ పెన్నులు మరియు డెలివరీ పరికరాలు',
    shortEn: 'Insulin Pens',
    shortTe: 'ఇన్సులిన్ పెన్',
    kind: 'mixed',
    defaultSearchQuery: 'humulin',
  },
  {
    id: 'drops',
    nameEn: 'Eye, ear and nasal drops',
    nameTe: 'కంటి, చెవి మరియు ముక్కు చుక్కలు',
    shortEn: 'Drops',
    shortTe: 'చుక్కలు',
    kind: 'medicine',
    defaultSearchQuery: 'carboxymethylcellulose',
  },
  {
    id: 'topicals',
    nameEn: 'Creams, gels and ointments',
    nameTe: 'క్రీములు, జెల్లు మరియు ఆయింట్‌మెంట్లు',
    shortEn: 'Creams & Gels',
    shortTe: 'క్రీములు',
    kind: 'medicine',
    defaultSearchQuery: 'hydrocortisone cream',
  },
  {
    id: 'vaccines',
    nameEn: 'Vaccines',
    nameTe: 'టీకాలు (వ్యాక్సిన్లు)',
    shortEn: 'Vaccines',
    shortTe: 'టీకాలు',
    kind: 'medicine',
    defaultSearchQuery: 'vaccine',
  },
  {
    id: 'infusion_pumps',
    nameEn: 'Infusion pumps',
    nameTe: 'ఇన్ఫ్యూషన్ పంపులు',
    shortEn: 'Infusion Pumps',
    shortTe: 'ఇన్ఫ్యూషన్ పంప్',
    kind: 'device',
  },
  {
    id: 'syringe_pumps',
    nameEn: 'Syringe pumps',
    nameTe: 'సిరంజీ పంపులు',
    shortEn: 'Syringe Pumps',
    shortTe: 'సిరంజీ పంప్',
    kind: 'device',
  },
  {
    id: 'oxygen_masks',
    nameEn: 'Oxygen masks and medical devices',
    nameTe: 'ఆక్సిజన్ మాస్క్‌లు మరియు వైద్య పరికరాలు',
    shortEn: 'Oxygen Masks',
    shortTe: 'ఆక్సిజన్ మాస్క్',
    kind: 'device',
  },
  {
    id: 'other_equipment',
    nameEn: 'Other commonly used medical equipment',
    nameTe: 'ఇతర సాధారణ వైద్య పరికరాలు',
    shortEn: 'Other Equipment',
    shortTe: 'ఇతర పరికరాలు',
    kind: 'device',
  },
];

export interface CuratedMedicineProduct {
  id: string;
  setid: string;
  categoryId: Exclude<MedicalCategoryId, 'all'>;
  displayName: string;
  displayNameTe: string;
  genericName: string;
  brandName: string;
  manufacturer: string;
  fluidCode?: 'NS' | 'D5W' | 'RL' | 'DNS' | 'RINGERS' | 'RL-D';
  composition?: string;
  packageVolume?: string;
  drugClass: string;
  labeledStrength: string;
  approvedRoutes: string;
  clinicalUses: string;
  precautionsAndRisks: string;
  monitoringInfo?: string;
  isInjectionReference?: boolean;
  prescriptionRequired: string;
  searchKeywords: string[];
  primaryImageName?: string;
  sourceName: string;
  sourceUrl: string;
  lastVerified: string;
}

export interface MedicalDeviceItem {
  id: string;
  categoryId: Exclude<MedicalCategoryId, 'all'>;
  nameEn: string;
  nameTe: string;
  capacityOrSize?: string;
  deviceType: string;
  intendedUses: string;
  safetyPrecautions: string;
  sterilityStatus: string;
  reusability: 'Single-use disposable' | 'Reusable (with cleaning/disinfection)' | 'Varies by manufacturer';
  imageUrl: string | null;
  imageAttribution?: string;
  imageSourceNote: string;
  sourceName: string;
  sourceUrl: string;
  lastVerified: string;
  searchKeywords: string[];
}

const VERIFIED_DATE = '2026-12-23';

function dmImg(setid: string, name: string): string {
  return `/api/medicines/image?setid=${encodeURIComponent(setid)}&name=${encodeURIComponent(name)}`;
}

export function getCuratedProductImageUrl(p: CuratedMedicineProduct): string | null {
  if (!p.primaryImageName) return null;
  return dmImg(p.setid, p.primaryImageName);
}

/**
 * Verified real FDA / NIH DailyMed products with authentic packaging photos.
 * Every setid & filename below was verified live against DailyMed REST API v2.
 */
export const CURATED_MEDICINE_PRODUCTS: CuratedMedicineProduct[] = [
  // ---- SALINE & IV FLUIDS (Separate Individual Cards) ----
  {
    id: 'iv_ns_hospira',
    setid: '018a8807-1331-41c3-4889-c7ec502a9043',
    categoryId: 'iv_fluids',
    fluidCode: 'NS',
    displayName: 'Normal Saline 0.9% (NS) — Sodium Chloride Injection',
    displayNameTe: 'నార్మల్ సెలైన్ 0.9% (NS) — సోడియం క్లోరైడ్ ఇంజెక్షన్',
    genericName: 'Sodium Chloride 0.9%',
    brandName: 'Sodium Chloride Injection, USP',
    manufacturer: 'Hospira, Inc.',
    composition: '0.9 g Sodium Chloride per 100 mL sterile water (154 mEq/L Na⁺, 154 mEq/L Cl⁻)',
    packageVolume: 'Refer to printed container label (varies by bag size)',
    drugClass: 'Isotonic Crystalloid IV Fluid',
    labeledStrength: '0.9% (9 mg/mL) — see official bag label',
    approvedRoutes: 'Intravenous (IV)',
    clinicalUses:
      'Hospital fluid replacement, extracellular volume resuscitation, electrolyte replacement, and diluent for compatible IV medications as ordered by a clinician.',
    precautionsAndRisks:
      'Fluid overload, pulmonary edema, hypernatremia, and hyperchloremic metabolic acidosis in excess or in patients with heart failure, kidney impairment, or severe edema.',
    monitoringInfo:
      'Clinicians monitor blood pressure, heart rate, fluid balance (intake/output), serum electrolytes, acid-base status, and IV insertion site.',
    prescriptionRequired: 'Prescription / Hospital Administration Only',
    searchKeywords: ['normal saline', 'ns', '0.9%', 'sodium chloride', 'saline', 'iv fluid', 'isotonic'],
    primaryImageName: 'sodium-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=018a8807-1331-41c3-4889-c7ec502a9043',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'iv_ns_fresenius',
    setid: '037ac04d-f8f3-4bb8-993a-ac8f7683ff83',
    categoryId: 'iv_fluids',
    fluidCode: 'NS',
    displayName: 'Sodium Chloride 0.9% IV (Fresenius Kabi)',
    displayNameTe: 'సోడియం క్లోరైడ్ 0.9% IV (ఫ్రెసేనియస్ కాబి)',
    genericName: 'Sodium Chloride 0.9%',
    brandName: 'Sodium Chloride Injection, USP',
    manufacturer: 'Fresenius Kabi USA, LLC',
    composition: 'Isotonic sterile sodium chloride solution (verify exact concentration on container label)',
    packageVolume: 'Information unavailable (verify printed bag volume in Photos)',
    drugClass: 'Isotonic Crystalloid IV Fluid',
    labeledStrength: 'Verify printed concentration on front label',
    approvedRoutes: 'Intravenous (IV)',
    clinicalUses:
      'Replacement of water and sodium chloride losses and clinical vehicle/diluent for compatible parenteral therapies.',
    precautionsAndRisks:
      'Use with caution in congestive heart failure, renal insufficiency, edema with sodium retention, and patients receiving corticosteroids.',
    monitoringInfo:
      'Monitor clinical hydration status, urine output, daily weight, and serum sodium/chloride levels during prolonged therapy.',
    prescriptionRequired: 'Prescription / Hospital Administration Only',
    searchKeywords: ['normal saline', 'ns', 'fresenius', 'sodium chloride', 'iv bag'],
    primaryImageName: 'sod1f-0001-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=037ac04d-f8f3-4bb8-993a-ac8f7683ff83',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'iv_dextrose_baxter',
    setid: '0332f34a-7038-47cc-ba59-d55cad6b73ca',
    categoryId: 'iv_fluids',
    fluidCode: 'D5W',
    displayName: 'Dextrose Injection (D5W / Dextrose Solutions)',
    displayNameTe: 'డెక్స్‌ట్రోస్ ఇంజెక్షన్ (D5W / డెక్స్‌ట్రోస్ ద్రవాలు)',
    genericName: 'Dextrose (Glucose)',
    brandName: 'Dextrose Injection, USP',
    manufacturer: 'Baxter Healthcare Corporation',
    composition: 'Sterile aqueous dextrose solution — check exact % (e.g., 5%, 10%) on official front label',
    packageVolume: 'Refer to printed container label',
    drugClass: 'Carbohydrate / Caloric & Free-Water IV Solution',
    labeledStrength: 'Verify exact % concentration on official label',
    approvedRoutes: 'Intravenous (IV)',
    clinicalUses:
      'Source of calories and free water for parenteral hydration and compatible medication dilution as directed by a physician.',
    precautionsAndRisks:
      'Hyperglycemia, fluid overload, hyponatremia, and phlebitis at higher concentrations. Avoid in acute intracranial hemorrhage unless clinically indicated.',
    monitoringInfo:
      'Clinicians monitor blood glucose, serum electrolytes (especially sodium and potassium), and fluid balance.',
    prescriptionRequired: 'Prescription / Hospital Administration Only',
    searchKeywords: ['dextrose', 'd5w', 'd10w', 'glucose', 'iv fluid', 'sugar saline'],
    primaryImageName: 'image-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0332f34a-7038-47cc-ba59-d55cad6b73ca',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'iv_rl_pure',
    setid: 'b809de66-be11-46c8-b1b4-ab32bc6faee2',
    categoryId: 'iv_fluids',
    fluidCode: 'RL',
    displayName: "Ringer's Lactate (RL) — Lactated Ringer's Injection",
    displayNameTe: 'రింగర్స్ లాక్టేట్ (RL) — లాక్టేటెడ్ రింగర్స్ ఇంజెక్షన్',
    genericName: 'Sodium Chloride, Potassium Chloride, Sodium Lactate & Calcium Chloride',
    brandName: "Lactated Ringer's Injection, USP",
    manufacturer: 'See official DailyMed label',
    composition: 'Balanced crystalloid containing Na⁺, K⁺, Ca²⁺, Cl⁻, and lactate (verify exact mEq/L on label)',
    packageVolume: 'Refer to printed container label',
    drugClass: 'Balanced Isotonic Crystalloid IV Fluid',
    labeledStrength: 'Verify exact electrolyte composition on official label',
    approvedRoutes: 'Intravenous (IV)',
    clinicalUses:
      'Source of water and electrolytes or alkalinizing agent in clinical hydration, perioperative fluid support, and volume replacement.',
    precautionsAndRisks:
      'Contains potassium and calcium — caution in hyperkalemia, severe renal failure, metabolic alkalosis, and incompatible with blood products containing citrate or certain drugs (e.g., ceftriaxone in the same line).',
    monitoringInfo:
      'Monitor serum potassium, calcium, lactate, renal function, acid-base status, and clinical volume response.',
    prescriptionRequired: 'Prescription / Hospital Administration Only',
    searchKeywords: ['rl', 'ringers lactate', 'lactated ringers', 'hartmann', 'balanced crystalloid', 'iv fluid'],
    primaryImageName: 'image-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b809de66-be11-46c8-b1b4-ab32bc6faee2',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'iv_dns_bbraun',
    setid: '8e6569ce-9714-497f-a94b-c6975c1d76f6',
    categoryId: 'iv_fluids',
    fluidCode: 'DNS',
    displayName: 'Dextrose Normal Saline (DNS / D5NS)',
    displayNameTe: 'డెక్స్‌ట్రోస్ నార్మల్ సెలైన్ (DNS / D5NS)',
    genericName: 'Dextrose and Sodium Chloride',
    brandName: 'Dextrose and Sodium Chloride Injection, USP',
    manufacturer: 'B. Braun Medical Inc.',
    composition: 'Combined dextrose and sodium chloride aqueous solution (check front label for exact % ratios)',
    packageVolume: 'Refer to printed container label',
    drugClass: 'Hypertonic/Maintenance IV Fluid',
    labeledStrength: 'Verify exact dextrose % and NaCl % on official label',
    approvedRoutes: 'Intravenous (IV)',
    clinicalUses:
      'Provides calories (dextrose), water, and sodium/chloride electrolytes when ordered for clinical maintenance or deficit replacement.',
    precautionsAndRisks:
      'Hyperglycemia, hypernatremia, fluid overload, peripheral edema, and hypokalemia with prolonged administration without potassium replacement.',
    monitoringInfo:
      'Monitor blood glucose, serum electrolytes, fluid balance, and IV site for irritation or extravasation.',
    prescriptionRequired: 'Prescription / Hospital Administration Only',
    searchKeywords: ['dns', 'd5ns', 'dextrose normal saline', 'dextrose sodium chloride', 'iv fluid'],
    primaryImageName: 'dextrose-and-sodium-chloride-injection-usp-1.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8e6569ce-9714-497f-a94b-c6975c1d76f6',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'iv_rl_dex',
    setid: '190da07e-a616-46e6-b4e5-1c0ba39306e5',
    categoryId: 'iv_fluids',
    fluidCode: 'RL-D',
    displayName: "Dextrose in Lactated Ringer's Injection",
    displayNameTe: 'లాక్టేటెడ్ రింగర్స్‌లో డెక్స్‌ట్రోస్ ఇంజెక్షన్',
    genericName: "Dextrose in Lactated Ringer's",
    brandName: "Dextrose in Lactated Ringer's Injection, USP",
    manufacturer: 'See official DailyMed label',
    composition: 'Dextrose with balanced electrolytes (Na⁺, K⁺, Ca²⁺, Cl⁻, lactate) — verify exact label',
    packageVolume: 'Refer to printed container label',
    drugClass: 'Balanced Electrolyte & Carbohydrate IV Fluid',
    labeledStrength: 'Verify exact composition on container label',
    approvedRoutes: 'Intravenous (IV)',
    clinicalUses:
      'Source of water, calories, and electrolytes in hospitalized patients as directed by a licensed clinician.',
    precautionsAndRisks:
      'Hyperglycemia, potassium retention in renal impairment, volume overload, and drug incompatibilities with calcium-containing fluids.',
    monitoringInfo:
      'Monitor blood glucose, electrolytes, acid-base status, urine output, and infusion site.',
    prescriptionRequired: 'Prescription / Hospital Administration Only',
    searchKeywords: ['dextrose', 'lactated ringers', 'rl', 'iv fluid'],
    primaryImageName: 'dextrose-in-lactated-ringers-injection-usp-in-exce-1.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=190da07e-a616-46e6-b4e5-1c0ba39306e5',
    lastVerified: VERIFIED_DATE,
  },

  // ---- INJECTIONS, VIALS & AMPOULES ----
  {
    id: 'inj_ceftriaxone',
    setid: '03283208-8616-4117-9d2b-aa8046017a4f',
    categoryId: 'injections',
    isInjectionReference: true,
    displayName: 'Ceftriaxone Sodium Injection (Vial)',
    displayNameTe: 'సెఫ్ట్రియాక్సోన్ సోడియం ఇంజెక్షన్ (వైల్)',
    genericName: 'Ceftriaxone Sodium',
    brandName: 'Ceftriaxone Sodium for Injection, USP',
    manufacturer: 'Hospira, Inc.',
    drugClass: 'Third-Generation Cephalosporin Antibiotic',
    labeledStrength: 'Powder for reconstitution — check vial label',
    approvedRoutes: 'Intravenous (IV) / Intramuscular (IM) (clinician administered)',
    clinicalUses:
      'Treatment of specific bacterial infections confirmed or suspected by a clinician. Not effective against viral infections.',
    precautionsAndRisks:
      'Severe beta-lactam/cephalosporin allergy, anaphylaxis, Clostridioides difficile-associated diarrhea, biliary sludging, and calcium-containing IV incompatibility.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['ceftriaxone', 'antibiotic', 'injection', 'vial', 'cephalosporin'],
    primaryImageName: 'ceftriaxone-vial-hospira-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=03283208-8616-4117-9d2b-aa8046017a4f',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'inj_epinephrine',
    setid: '01fd19cd-190c-4989-b733-60ba95941297',
    categoryId: 'injections',
    isInjectionReference: true,
    displayName: 'Epinephrine (Adrenaline) 1 mL Ampule',
    displayNameTe: 'ఎపినెఫ్రిన్ (అడ్రినలిన్) 1 mL యాంపుల్',
    genericName: 'Epinephrine',
    brandName: 'Epinephrine Injection, USP',
    manufacturer: 'Glenmark Pharmaceuticals Inc.',
    drugClass: 'Sympathomimetic / Alpha & Beta Adrenergic Agonist',
    labeledStrength: 'Check printed concentration (mg/mL and ratio) on ampule label',
    approvedRoutes: 'Intramuscular (IM) / Subcutaneous / Clinical IV per emergency protocol',
    clinicalUses:
      'Emergency clinician-directed treatment of severe allergic reactions (anaphylaxis) and specific acute care indications.',
    precautionsAndRisks:
      'High-alert medication: dosing errors between concentrations can be life-threatening. May cause severe tachycardia, hypertension, arrhythmias, or ischemia.',
    prescriptionRequired: 'Prescription / Emergency Medical Use Only',
    searchKeywords: ['epinephrine', 'adrenaline', 'ampule', 'ampoule', 'anaphylaxis', 'injection'],
    primaryImageName: '1ml-ampule-label.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=01fd19cd-190c-4989-b733-60ba95941297',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'inj_paracetamol_iv',
    setid: '1c8fef8f-2ff5-4bea-bccb-90c2c8544c21',
    categoryId: 'injections',
    isInjectionReference: true,
    displayName: 'Acetaminophen (Paracetamol) IV Injection',
    displayNameTe: 'ఎసిటమినోఫెన్ (పారాసెటమాల్) IV ఇంజెక్షన్',
    genericName: 'Acetaminophen (Paracetamol)',
    brandName: 'Acetaminophen Injection',
    manufacturer: 'See official DailyMed label',
    drugClass: 'Non-opioid Analgesic & Antipyretic',
    labeledStrength: 'Verify printed concentration & vial volume on carton/vial',
    approvedRoutes: 'Intravenous (IV) infusion (clinical setting)',
    clinicalUses:
      'Short-term hospital management of mild-to-moderate pain or fever reduction when oral administration is not possible.',
    precautionsAndRisks:
      'Serious hepatotoxicity (liver injury) if total daily dose from ALL acetaminophen/paracetamol sources is exceeded. Extreme caution in hepatic impairment or chronic alcohol use.',
    prescriptionRequired: 'Prescription / Hospital Use Only',
    searchKeywords: ['paracetamol', 'acetaminophen', 'iv', 'fever', 'pain', 'injection'],
    primaryImageName: 'acetaminopheninjcarton.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1c8fef8f-2ff5-4bea-bccb-90c2c8544c21',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'inj_pantoprazole_iv',
    setid: '014f9762-6948-46b7-8659-5c89f35ad8bf',
    categoryId: 'injections',
    isInjectionReference: true,
    displayName: 'Pantoprazole Sodium IV (Vial)',
    displayNameTe: 'పాంటోప్రజోల్ సోడియం IV (వైల్)',
    genericName: 'Pantoprazole Sodium',
    brandName: 'Pantoprazole Sodium for Injection',
    manufacturer: 'See official DailyMed label',
    drugClass: 'Proton Pump Inhibitor (PPI)',
    labeledStrength: 'Check vial carton for printed mg per vial',
    approvedRoutes: 'Intravenous (IV)',
    clinicalUses:
      'Short-term hospital acid suppression when oral PPI therapy is unsuitable, as determined by a physician.',
    precautionsAndRisks:
      'Hypersensitivity reactions, injection-site thrombophlebitis, hypomagnesemia (prolonged use), and interactions with drugs dependent on gastric pH.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['pantoprazole', 'ppi', 'acidity', 'gerd', 'injection', 'iv'],
    primaryImageName: 'panto-vz-carton.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=014f9762-6948-46b7-8659-5c89f35ad8bf',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'inj_ondansetron_iv',
    setid: '438c3d28-8bed-50f0-e063-6394a90a18e4',
    categoryId: 'injections',
    isInjectionReference: true,
    displayName: 'Ondansetron Hydrochloride Injection',
    displayNameTe: 'ఒండాన్‌సెట్రాన్ హైడ్రోక్లోరైడ్ ఇంజెక్షన్',
    genericName: 'Ondansetron Hydrochloride',
    brandName: 'Ondansetron Hydrochloride Injection',
    manufacturer: 'See official DailyMed label',
    drugClass: '5-HT3 Receptor Antagonist (Antiemetic)',
    labeledStrength: 'Check official vial label for mg/mL concentration',
    approvedRoutes: 'Intravenous (IV) / Intramuscular (IM)',
    clinicalUses:
      'Prevention or treatment of clinician-assessed nausea and vomiting (e.g., postoperative or therapy-related).',
    precautionsAndRisks:
      'QT interval prolongation, serotonin syndrome risk with serotonergic medicines, hypersensitivity, and headache/constipation.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['ondansetron', 'nausea', 'vomiting', 'antiemetic', 'injection'],
    primaryImageName: 'image-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=438c3d28-8bed-50f0-e063-6394a90a18e4',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'inj_humulin_r_vial',
    setid: 'b519bd83-038c-4ec5-a231-a51ec5cc291f',
    categoryId: 'injections',
    isInjectionReference: true,
    displayName: 'Humulin R (Insulin Human) Vial',
    displayNameTe: 'హ్యూములిన్ R (ఇన్సులిన్ హ్యూమన్) వైల్',
    genericName: 'Insulin Human (Regular)',
    brandName: 'Humulin R',
    manufacturer: 'Eli Lilly and Company',
    drugClass: 'Short-Acting Human Insulin',
    labeledStrength: 'See official carton label (units/mL & vial volume)',
    approvedRoutes: 'Subcutaneous / Clinical IV per prescribing label',
    clinicalUses:
      'Glycemic control in patients with diabetes mellitus under ongoing clinician supervision.',
    precautionsAndRisks:
      'High-alert medicine: severe hypoglycemia, hypokalemia, and lipodystrophy. Never share vials or needles; always confirm concentration (U-100 vs U-500).',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['insulin', 'humulin r', 'diabetes', 'vial', 'injection'],
    primaryImageName: 'humulin-r100-3ml-vial-carton-050-00.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b519bd83-038c-4ec5-a231-a51ec5cc291f',
    lastVerified: VERIFIED_DATE,
  },

  // ---- INHALERS ----
  {
    id: 'inh_albuterol',
    setid: '04c8a345-0a0d-5a01-e063-6294a90a40d2',
    categoryId: 'inhalers',
    displayName: 'Albuterol (Salbutamol) Sulfate HFA Inhaler',
    displayNameTe: 'ఆల్బుటెరాల్ (సాల్బుటమాల్) సల్ఫేట్ HFA ఇన్‌హేలర్',
    genericName: 'Albuterol Sulfate',
    brandName: 'Albuterol Sulfate HFA',
    manufacturer: 'See official DailyMed label',
    drugClass: 'Short-Acting Beta-2 Agonist (SABA) Bronchodilator',
    labeledStrength: 'Verify mcg per actuation on official canister/carton',
    approvedRoutes: 'Oral Inhalation (Metered-Dose Inhaler)',
    clinicalUses:
      'Relief or prevention of bronchospasm in asthma and reversible obstructive airway disease as prescribed.',
    precautionsAndRisks:
      'Paradoxical bronchospasm, tachycardia, tremor, and hypokalemia. Increasing rescue inhaler use warrants urgent clinician review.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['albuterol', 'salbutamol', 'inhaler', 'asthma', 'hfa', 'bronchodilator'],
    primaryImageName: 'Albuterol Sulfate 80425-0359-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=04c8a345-0a0d-5a01-e063-6294a90a40d2',
    lastVerified: VERIFIED_DATE,
  },

  // ---- INSULIN PENS ----
  {
    id: 'pen_humulin_n',
    setid: 'f6edd793-440b-40c2-96b5-c16133b7a921',
    categoryId: 'insulin_pens',
    displayName: 'Humulin N KwikPen (Insulin Human)',
    displayNameTe: 'హ్యూములిన్ N క్విక్‌పెన్ (ఇన్సులిన్ హ్యూమన్)',
    genericName: 'Insulin Human (NPH Isophane Suspension)',
    brandName: 'Humulin N KwikPen',
    manufacturer: 'Eli Lilly and Company',
    drugClass: 'Intermediate-Acting Human Insulin',
    labeledStrength: 'Check printed units/mL on KwikPen carton',
    approvedRoutes: 'Subcutaneous Injection (Pen Device)',
    clinicalUses:
      'Blood glucose management in diabetes mellitus as prescribed by a physician.',
    precautionsAndRisks:
      'Never share insulin pens between individuals due to bloodborne infection risk. Monitor for hypoglycemia; check suspension uniformity before prescribed use.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['insulin pen', 'humulin n', 'kwikpen', 'diabetes', 'eli lilly'],
    primaryImageName: 'humulin-n-kpen-carton-030-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f6edd793-440b-40c2-96b5-c16133b7a921',
    lastVerified: VERIFIED_DATE,
  },

  // ---- TABLETS & CAPSULES ----
  {
    id: 'tab_amox_clav',
    setid: '36efc48d-f5cf-fdb4-e063-6294a90a720b',
    categoryId: 'tablets',
    displayName: 'Amoxicillin & Clavulanate Potassium Tablet',
    displayNameTe: 'అమోక్సిసిలిన్ మరియు క్లావులనేట్ పొటాషియం టాబ్లెట్',
    genericName: 'Amoxicillin and Clavulanate Potassium',
    brandName: 'Amoxicillin and Clavulanate Potassium',
    manufacturer: 'See official DailyMed label',
    drugClass: 'Beta-Lactam Antibiotic / Beta-Lactamase Inhibitor',
    labeledStrength: 'Verify exact mg/mg strength on official blister/bottle label',
    approvedRoutes: 'Oral',
    clinicalUses:
      'Clinician-prescribed treatment of susceptible bacterial infections. Does not treat colds, flu, or viral illness.',
    precautionsAndRisks:
      'Severe penicillin allergy risk, gastrointestinal upset, diarrhea, hepatic dysfunction, and antibiotic resistance if misused.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['amoxicillin', 'clavulanate', 'tablet', 'antibiotic', 'capsule'],
    primaryImageName: '68071-3864-4.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=36efc48d-f5cf-fdb4-e063-6294a90a720b',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'tab_ondansetron',
    setid: '4c74336c-11ec-420a-80e1-d8e4a8f1c46d',
    categoryId: 'tablets',
    displayName: 'Ondansetron Orally Disintegrating Tablet (ODT)',
    displayNameTe: 'ఒండాన్‌సెట్రాన్ నోటిలో కరిగే టాబ్లెట్ (ODT)',
    genericName: 'Ondansetron',
    brandName: 'Ondansetron ODT',
    manufacturer: 'Chartwell RX, LLC',
    drugClass: '5-HT3 Receptor Antagonist (Antiemetic)',
    labeledStrength: 'Check printed mg per tablet on label',
    approvedRoutes: 'Oral (Orally Disintegrating)',
    clinicalUses:
      'Prevention of nausea and vomiting when prescribed by a licensed clinician.',
    precautionsAndRisks:
      'QT prolongation, serotonin syndrome risk, phenylketonuria warning if aspartame-containing ODT, and hypersensitivity.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['ondansetron', 'tablet', 'odt', 'nausea', 'vomiting'],
    primaryImageName: 'ondansetron-od-tablets-16mg-label.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4c74336c-11ec-420a-80e1-d8e4a8f1c46d',
    lastVerified: VERIFIED_DATE,
  },

  // ---- SYRUPS & ORAL MEDICINES ----
  {
    id: 'syr_acetaminophen',
    setid: '40507559-aee4-a603-e063-6394a90afc4f',
    categoryId: 'syrups',
    displayName: 'Acetaminophen (Paracetamol) Oral Suspension',
    displayNameTe: 'ఎసిటమినోఫెన్ (పారాసెటమాల్) ఓరల్ సస్పెన్షన్',
    genericName: 'Acetaminophen (Paracetamol)',
    brandName: 'Onessip Acetaminophen Oral Suspension',
    manufacturer: 'See official DailyMed label',
    drugClass: 'Analgesic / Antipyretic Oral Liquid',
    labeledStrength: 'Check exact mg/mL concentration on printed package',
    approvedRoutes: 'Oral',
    clinicalUses:
      'Temporary relief of minor aches, pains, and fever reduction as directed on the label or by a physician.',
    precautionsAndRisks:
      'Double-check concentration and measuring device — never mix household spoons with oral liquids. Excess total daily intake can cause liver damage.',
    prescriptionRequired: 'OTC / Clinician-Guided for Pediatrics',
    searchKeywords: ['syrup', 'oral suspension', 'paracetamol', 'acetaminophen', 'fever'],
    primaryImageName: 'Acetaminophen Liquid Bubble Gum Sachet Carton_CC.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=40507559-aee4-a603-e063-6394a90afc4f',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'syr_amox_clav',
    setid: 'f0a6d21d-203f-4fde-b010-a2730b86b491',
    categoryId: 'syrups',
    displayName: 'Amoxicillin & Clavulanate Oral Suspension',
    displayNameTe: 'అమోక్సిసిలిన్ & క్లావులనేట్ ఓరల్ సస్పెన్షన్',
    genericName: 'Amoxicillin and Clavulanate Potassium',
    brandName: 'Amoxicillin and Clavulanate Powder for Oral Suspension',
    manufacturer: 'NorthStar Rx LLC',
    drugClass: 'Oral Antibiotic Suspension',
    labeledStrength: 'Powder for reconstitution — verify exact mg/5 mL on label',
    approvedRoutes: 'Oral',
    clinicalUses:
      'Physician-prescribed antibacterial liquid therapy for susceptible infections.',
    precautionsAndRisks:
      'Refrigeration/expiry limits apply after reconstitution. Penicillin allergy and gastrointestinal side effects possible.',
    prescriptionRequired: 'Prescription Only (Rx)',
    searchKeywords: ['syrup', 'amoxicillin', 'oral suspension', 'antibiotic'],
    primaryImageName: 'amoxiclav-str1.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f0a6d21d-203f-4fde-b010-a2730b86b491',
    lastVerified: VERIFIED_DATE,
  },

  // ---- EYE, EAR & NASAL DROPS ----
  {
    id: 'drp_refresh_plus',
    setid: '0f6a4b4b-cde6-4518-84b5-ce997f1154a7',
    categoryId: 'drops',
    displayName: 'REFRESH PLUS Lubricant Eye Drops',
    displayNameTe: 'రిఫ్రెష్ ప్లస్ లూబ్రికెంట్ కంటి చుక్కలు',
    genericName: 'Carboxymethylcellulose Sodium',
    brandName: 'REFRESH PLUS',
    manufacturer: 'Allergan, Inc.',
    drugClass: 'Ophthalmic Lubricant (Artificial Tears)',
    labeledStrength: 'Verify printed % on carton/vials',
    approvedRoutes: 'Ophthalmic (Eye Drops)',
    clinicalUses:
      'Temporary relief of burning, irritation, and discomfort due to dryness of the eye or exposure to wind/sun.',
    precautionsAndRisks:
      'Do not touch vial tip to any surface or eye to avoid contamination. Stop use and see a doctor for eye pain, vision changes, or persistent redness.',
    prescriptionRequired: 'OTC (Over-the-Counter)',
    searchKeywords: ['eye drops', 'artificial tears', 'dry eye', 'carboxymethylcellulose', 'refresh'],
    primaryImageName: 'refresh-plus-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0f6a4b4b-cde6-4518-84b5-ce997f1154a7',
    lastVerified: VERIFIED_DATE,
  },

  // ---- CREAMS, GELS & OINTMENTS ----
  {
    id: 'top_hydrocortisone',
    setid: '3bd1da8d-5142-798c-e063-6294a90a7be6',
    categoryId: 'topicals',
    displayName: 'Hydrocortisone Topical Cream',
    displayNameTe: 'హైడ్రోకార్టిసోన్ క్రీమ్',
    genericName: 'Hydrocortisone',
    brandName: 'SurviveX Hydrocortisone Cream',
    manufacturer: 'See official DailyMed label',
    drugClass: 'Topical Corticosteroid (Low Potency)',
    labeledStrength: 'Verify printed % on tube/carton label',
    approvedRoutes: 'Topical (External Skin Use Only)',
    clinicalUses:
      'Temporary relief of itching associated with minor skin irritations, inflammation, and rashes per label guidance.',
    precautionsAndRisks:
      'External use only. Avoid eyes, broken/infected skin, or prolonged use over large areas without clinician direction.',
    prescriptionRequired: 'OTC (Low strength) / Rx (Higher strengths)',
    searchKeywords: ['cream', 'hydrocortisone', 'itch', 'rash', 'ointment', 'topical'],
    primaryImageName: 'SurviveX hydrocortisone.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3bd1da8d-5142-798c-e063-6294a90a7be6',
    lastVerified: VERIFIED_DATE,
  },

  // ---- VACCINES ----
  {
    id: 'vax_hepb',
    setid: 'b5bd99e4-569d-48d5-ba75-16e69f8c409a',
    categoryId: 'vaccines',
    displayName: 'Recombivax HB (Hepatitis B Vaccine)',
    displayNameTe: 'రికాంబివ్యాక్స్ HB (హెపటైటిస్ B టీకా)',
    genericName: 'Hepatitis B Vaccine (Recombinant)',
    brandName: 'Recombivax HB',
    manufacturer: 'Merck Sharp & Dohme LLC',
    drugClass: 'Recombinant Viral Vaccine',
    labeledStrength: 'Verify formulation & mcg/mL on official vial/syringe label',
    approvedRoutes: 'Intramuscular (IM) (clinician administered)',
    clinicalUses:
      'Active immunization against infection caused by known subtypes of hepatitis B virus per national immunization schedule.',
    precautionsAndRisks:
      'Severe allergic reaction (e.g., to yeast or prior dose), local soreness, low-grade fever. Maintain strict cold-chain storage per official prescribing label.',
    prescriptionRequired: 'Clinician / Immunization Clinic Administration',
    searchKeywords: ['vaccine', 'hepatitis b', 'recombivax', 'immunization'],
    primaryImageName: 'recombivax-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b5bd99e4-569d-48d5-ba75-16e69f8c409a',
    lastVerified: VERIFIED_DATE,
  },
  {
    id: 'vax_flu',
    setid: '3dd1c6d2-b054-4803-bb21-460b1b090d4c',
    categoryId: 'vaccines',
    displayName: 'Seasonal Influenza Vaccine',
    displayNameTe: 'సీజనల్ ఇన్‌ఫ్లుయెంజా (ఫ్లూ) టీకా',
    genericName: 'Influenza Vaccine',
    brandName: 'MFLUSIVA (Influenza Vaccine, mRNA)',
    manufacturer: 'ModernaTX, Inc.',
    drugClass: 'Seasonal Influenza Vaccine',
    labeledStrength: 'Check official carton for antigen & volume details',
    approvedRoutes: 'Intramuscular (IM) (clinician administered)',
    clinicalUses:
      'Active immunization for the prevention of influenza disease per official label indications and age group.',
    precautionsAndRisks:
      'Severe allergic reaction history to vaccine components, injection-site pain, fatigue, or transient fever. Requires verified cold-chain handling.',
    prescriptionRequired: 'Clinician / Immunization Clinic Administration',
    searchKeywords: ['vaccine', 'flu', 'influenza', 'immunization'],
    primaryImageName: 'image-01.jpg',
    sourceName: 'NIH DailyMed (U.S. NLM)',
    sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3dd1c6d2-b054-4803-bb21-460b1b090d4c',
    lastVerified: VERIFIED_DATE,
  },
];

/**
 * Medical Devices & Syringes Reference Catalog.
 * Real verified Wikimedia Commons photos are used ONLY where verified.
 * Where no genuine open-licensed photo was retrieved, imageUrl is explicitly null
 * so the UI honestly displays "Information unavailable" (zero fake images!).
 */
export const MEDICAL_DEVICE_CATALOG: MedicalDeviceItem[] = [
  // ---- SYRINGES: 1 mL, 2 mL, 3 mL, 5 mL, 10 mL ----
  {
    id: 'syr_1ml',
    categoryId: 'syringes',
    capacityOrSize: '1 mL',
    nameEn: '1 mL Sterile Disposable Syringe (Tuberculin / Fine Graduations)',
    nameTe: '1 mL స్టెరైల్ డిస్పోజబుల్ సిరంజీ',
    deviceType: 'Piston syringe — fine-scale graduated barrel (0.01 mL / unit markings vary)',
    intendedUses:
      'Small-volume clinical injections, allergy/intradermal testing, and accurate micro-volume fluid measurement under clinician supervision.',
    safetyPrecautions:
      'Verify sterile unopened peel-pack, expiry date, and printed scale (do NOT substitute insulin-unit syringes for mL dosing). Never recap or reuse needles; dispose immediately in a sharps container.',
    sterilityStatus: 'Sterile (EO or gamma sterilized inside intact sealed packaging)',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'WHO Safe Injection & U.S. FDA Medical Devices Guidance',
    sourceUrl: 'https://www.who.int/teams/integrated-health-services/infection-prevention-control/injection-safety',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['1 ml', '1ml', 'syringe', 'needle', 'tuberculin', 'small volume'],
  },
  {
    id: 'syr_2ml',
    categoryId: 'syringes',
    capacityOrSize: '2 mL',
    nameEn: '2 mL Sterile Disposable Syringe',
    nameTe: '2 mL స్టెరైల్ డిస్పోజబుల్ సిరంజీ',
    deviceType: 'Hypodermic Luer-slip or Luer-lock single-use syringe',
    intendedUses:
      'Routine small-volume intramuscular (IM), subcutaneous (SC), or IV bolus medication delivery by trained healthcare staff.',
    safetyPrecautions:
      'Inspect packaging integrity and expiry date before use. Confirm needle gauge/length with clinician protocol. Dispose immediately in a puncture-resistant sharps bin.',
    sterilityStatus: 'Sterile inside intact sealed packaging',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'WHO Injection Safety Guidelines',
    sourceUrl: 'https://www.who.int/teams/integrated-health-services/infection-prevention-control/injection-safety',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['2 ml', '2ml', 'syringe', 'needle', 'im', 'disposable'],
  },
  {
    id: 'syr_3ml',
    categoryId: 'syringes',
    capacityOrSize: '3 mL',
    nameEn: '3 mL Sterile Disposable Syringe',
    nameTe: '3 mL స్టెరైల్ డిస్పోజబుల్ సిరంజీ',
    deviceType: 'Graduated Luer-lock / Luer-slip hypodermic syringe',
    intendedUses:
      'Standard clinical administration of injectable medications up to 3 mL, vaccine delivery, or minor aspiration procedures.',
    safetyPrecautions:
      'Confirm graduation increments (typically 0.1 mL). Single-patient, single-use only — reuse transmits bloodborne infections such as HIV, HBV, and HCV.',
    sterilityStatus: 'Sterile inside intact sealed packaging',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'U.S. FDA Piston Syringe Safety',
    sourceUrl: 'https://www.fda.gov/medical-devices',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['3 ml', '3ml', 'syringe', 'needle', 'luer lock'],
  },
  {
    id: 'syr_5ml',
    categoryId: 'syringes',
    capacityOrSize: '5 mL',
    nameEn: '5 mL Sterile Disposable Syringe',
    nameTe: '5 mL స్టెరైల్ డిస్పోజబుల్ సిరంజీ',
    deviceType: 'Medium-volume graduated sterile syringe',
    intendedUses:
      'Reconstitution of vial powders, medium-volume IM/IV administration, or routine venous flushing by healthcare professionals.',
    safetyPrecautions:
      'Do not use if wrapper is torn, damp, or past expiry. Verify exact graduation marks before drawing any fluid. Use sharps safety disposal.',
    sterilityStatus: 'Sterile inside intact sealed packaging',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'WHO Safe Injection Guidelines',
    sourceUrl: 'https://www.who.int/teams/integrated-health-services/infection-prevention-control/injection-safety',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['5 ml', '5ml', 'syringe', 'needle', 'disposable'],
  },
  {
    id: 'syr_10ml',
    categoryId: 'syringes',
    capacityOrSize: '10 mL',
    nameEn: '10 mL Sterile Disposable Syringe',
    nameTe: '10 mL స్టెరైల్ డిస్పోజబుల్ సిరంజీ',
    deviceType: 'Large-volume graduated sterile Luer-lock / Luer-slip syringe',
    intendedUses:
      'Saline flushing of IV catheters (reduced pressure vs small syringes), dilution/reconstitution, blood sampling, and controlled syringe-pump or clinical IV delivery.',
    safetyPrecautions:
      'Verify compatibility with infusion/syringe pumps when applicable. Never reuse; follow strict aseptic non-touch technique and sharps disposal.',
    sterilityStatus: 'Sterile inside intact sealed packaging',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'U.S. FDA Medical Devices Safety',
    sourceUrl: 'https://www.fda.gov/medical-devices',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['10 ml', '10ml', 'syringe', 'needle', 'flush', 'large volume'],
  },

  // ---- OTHER ESSENTIAL MEDICAL DEVICES ----
  {
    id: 'dev_iv_set',
    categoryId: 'iv_sets',
    nameEn: 'IV Infusion Set (Macro / Micro Drip)',
    nameTe: 'IV ఇన్ఫ్యూషన్ సెట్ (మ్యాక్రో / మైక్రో డ్రిప్)',
    deviceType: 'Gravity or pump-compatible sterile tubing set with drip chamber & roller clamp',
    intendedUses:
      'Connects an approved IV fluid bag/bottle to a peripheral or central venous access device for clinician-ordered infusions.',
    safetyPrecautions:
      'Prime tubing completely to expel air bubbles before connecting. Confirm drop factor (drops/mL) printed on packaging. Replace per hospital infection-control protocol.',
    sterilityStatus: 'Sterile, non-pyrogenic (sealed pouch)',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'WHO Safe Injection & Infusion Reference',
    sourceUrl: 'https://www.who.int/teams/integrated-health-services/infection-prevention-control',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['iv infusion set', 'drip set', 'iv tubing', 'macro drip', 'micro drip'],
  },
  {
    id: 'dev_iv_cannula',
    categoryId: 'iv_cannulas',
    nameEn: 'Peripheral IV Cannula (Color-Coded Gauges)',
    nameTe: 'పెరిఫెరల్ IV కాన్యులా (రంగు కోడ్ గేజ్‌లు)',
    deviceType: 'Flexible over-the-needle intravenous catheter',
    intendedUses:
      'Temporary peripheral venous access for IV fluids, antibiotics, blood products, or emergency medications inserted by trained staff.',
    safetyPrecautions:
      'Insertion strictly requires trained healthcare professionals and sterile skin prep. Never reinsert needle into catheter (catheter embolism risk). Monitor site for redness, swelling, or leakage.',
    sterilityStatus: 'Sterile inside intact blister/peel pack',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'U.S. FDA Intravascular Catheter Safety',
    sourceUrl: 'https://www.fda.gov/medical-devices',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['iv cannula', 'venflon', 'catheter', 'gauge', 'intravenous access'],
  },
  {
    id: 'dev_nebulizer',
    categoryId: 'nebulizers',
    nameEn: 'Nebulizer & Aerosol Mask',
    nameTe: 'నెబ్యులైజర్ మరియు ఏరోసోల్ మాస్క్',
    deviceType: 'Compressor / ultrasonic / mesh aerosol delivery device',
    intendedUses:
      'Converts clinician-prescribed liquid respiratory medications into a breathable mist inhaled through a mask or mouthpiece.',
    safetyPrecautions:
      'Wash and air-dry medication cup and mask after every use according to manufacturer instructions to prevent microbial growth. Do not add unprescribed liquids.',
    sterilityStatus: 'Non-sterile (clean before first use)',
    reusability: 'Reusable (with cleaning/disinfection)',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/Nebulizer.JPG/640px-Nebulizer.JPG',
    imageAttribution: 'Photo via Wikimedia Commons (Nebulizer.JPG)',
    imageSourceNote: 'Verified Wikimedia Commons photograph',
    sourceName: 'NIH MedlinePlus — Nebulizers',
    sourceUrl: 'https://medlineplus.gov/',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['nebulizer', 'mask', 'aerosol', 'asthma', 'mist', 'breathing'],
  },
  {
    id: 'dev_insulin_pen_ref',
    categoryId: 'insulin_pens',
    nameEn: 'Insulin Pen Delivery Device (Labeled Reference)',
    nameTe: 'ఇన్సులిన్ పెన్ డెలివరీ పరికరం (లేబుల్ చేసిన సూచన)',
    deviceType: 'Pre-filled or cartridge-based subcutaneous insulin injector pen',
    intendedUses:
      'Enables metered subcutaneous delivery of prescribed insulin using sterile single-use pen needles.',
    safetyPrecautions:
      'Strictly single-patient only (never share pens). Always attach a fresh sterile pen needle for each injection and remove afterward. Confirm insulin type and expiration date before use.',
    sterilityStatus: 'Non-sterile pen body; pen needles are sterile single-use',
    reusability: 'Varies by manufacturer',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Insulin_pen_%28labeled%29.jpg/640px-Insulin_pen_%28labeled%29.jpg',
    imageAttribution: 'Photo via Wikimedia Commons (Insulin pen labeled)',
    imageSourceNote: 'Verified Wikimedia Commons labeled photograph',
    sourceName: 'U.S. FDA — Insulin Pens Safety',
    sourceUrl: 'https://www.fda.gov/medical-devices',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['insulin pen', 'delivery device', 'pen needle', 'diabetes'],
  },
  {
    id: 'dev_spacer',
    categoryId: 'inhalers',
    nameEn: 'Valved Holding Chamber (Inhaler Spacer)',
    nameTe: 'వాల్వ్డ్ హోల్డింగ్ ఛాంబర్ (ఇన్‌హేలర్ స్పేసర్)',
    deviceType: 'Anti-static chamber attachment for Metered-Dose Inhalers (MDI)',
    intendedUses:
      'Improves aerosol coordination and reduces throat deposition when using prescribed metered-dose inhalers.',
    safetyPrecautions:
      'Check compatibility with the inhaler mouthpiece. Clean periodically in warm soapy water and air-dry (do not towel-dry inside). Single-patient hygiene recommended.',
    sterilityStatus: 'Non-sterile',
    reusability: 'Reusable (with cleaning/disinfection)',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'CDC / NIH Asthma Device Guidance',
    sourceUrl: 'https://www.nhlbi.nih.gov/',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['spacer', 'inhaler', 'mdi', 'holding chamber', 'asthma'],
  },
  {
    id: 'dev_infusion_pump',
    categoryId: 'infusion_pumps',
    nameEn: 'Volumetric IV Infusion Pump',
    nameTe: 'వాల్యూమెట్రిక్ IV ఇన్ఫ్యూషన్ పంప్',
    deviceType: 'Electronic medical infusion controller',
    intendedUses:
      'Hospital device used by trained clinicians to deliver IV fluids and medications at precisely controlled flow rates with safety alarms.',
    safetyPrecautions:
      'Operated strictly by trained healthcare staff. App NEVER calculates or recommends infusion rates. Requires calibrated, compatible IV tubing and regular biomedical checks.',
    sterilityStatus: 'Non-sterile equipment (uses sterile disposable tubing)',
    reusability: 'Reusable (with cleaning/disinfection)',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic device photo not verified yet.',
    sourceName: 'U.S. FDA Infusion Pumps Initiative',
    sourceUrl: 'https://www.fda.gov/medical-devices/general-hospital-devices-and-supplies/infusion-pumps',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['infusion pump', 'iv pump', 'volumetric', 'hospital device'],
  },
  {
    id: 'dev_syringe_pump',
    categoryId: 'syringe_pumps',
    nameEn: 'Syringe Infusion Pump',
    nameTe: 'సిరంజీ ఇన్ఫ్యూషన్ పంప్',
    deviceType: 'Precision motor-driven syringe infusion device',
    intendedUses:
      'Delivers very small, tightly controlled volumes of critical medications from calibrated syringes in ICUs, NICUs, and operating rooms.',
    safetyPrecautions:
      'Verify exact syringe brand/size loaded in pump settings; wrong selection causes severe dosing errors. Operated exclusively by qualified clinical staff.',
    sterilityStatus: 'Non-sterile equipment (uses sterile disposable syringe & line)',
    reusability: 'Reusable (with cleaning/disinfection)',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic device photo not verified yet.',
    sourceName: 'U.S. FDA Infusion & Syringe Pumps',
    sourceUrl: 'https://www.fda.gov/medical-devices/general-hospital-devices-and-supplies/infusion-pumps',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['syringe pump', 'micro infusion', 'icu', 'nicu'],
  },
  {
    id: 'dev_oxygen_mask',
    categoryId: 'oxygen_masks',
    nameEn: 'Medical Oxygen Mask (Simple / Non-Rebreather)',
    nameTe: 'మెడికల్ ఆక్సిజన్ మాస్క్ (సింపుల్ / నాన్-రీబ్రీదర్)',
    deviceType: 'Respiratory oxygen delivery interface',
    intendedUses:
      'Delivers supplemental medical oxygen prescribed by a clinician with continuous monitoring of oxygen saturation (SpO₂).',
    safetyPrecautions:
      'Oxygen supports combustion — keep strictly away from open flames, sparks, smoking, and petroleum/oil products. Flow settings must be ordered by a clinician.',
    sterilityStatus: 'Clean / Single-patient disposable',
    reusability: 'Single-use disposable',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic labeled packaging photo not verified yet.',
    sourceName: 'WHO Oxygen Therapy & Safety Reference',
    sourceUrl: 'https://www.who.int/health-topics/oxygen',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['oxygen mask', 'non rebreather', 'spo2', 'respiratory', 'o2'],
  },
  {
    id: 'dev_pulse_oximeter',
    categoryId: 'other_equipment',
    nameEn: 'Fingertip Pulse Oximeter',
    nameTe: 'ఫింగర్‌టిప్ పల్స్ ఆక్సిమీటర్',
    deviceType: 'Non-invasive optical SpO₂ & pulse rate monitor',
    intendedUses:
      'Estimates peripheral oxygen saturation (SpO₂) and pulse rate; readings support clinical assessment alongside symptoms.',
    safetyPrecautions:
      'Accuracy can be affected by dark nail polish, cold hands, motion, poor circulation, and skin pigmentation. Always seek care for breathing trouble regardless of reading.',
    sterilityStatus: 'Non-sterile',
    reusability: 'Reusable (with cleaning/disinfection)',
    imageUrl: null,
    imageSourceNote: 'Information unavailable — authentic product photo not verified yet.',
    sourceName: 'U.S. FDA Pulse Oximeters Guidance',
    sourceUrl: 'https://www.fda.gov/medical-devices/safety-communications/pulse-oximeter-accuracy-and-limitations-fda-safety-communication',
    lastVerified: VERIFIED_DATE,
    searchKeywords: ['pulse oximeter', 'spo2', 'oxygen monitor', 'equipment'],
  },
];

export const MED_UI_STRINGS: Record<
  MedicalLang,
  {
    heading: string;
    subtitle: string;
    searchPlaceholder: string;
    searchBtn: string;
    clearBtn: string;
    allCategories: string;
    scanLabelBtn: string;
    liveResultsHeading: string;
    curatedHeading: string;
    devicesHeading: string;
    ivFluidSpotlight: string;
    syringeComparison: string;
    safetyBanner: string;
    infoUnavailable: string;
    photoUnavailable: string;
    viewDetails: string;
    officialSource: string;
    lastVerified: string;
    prescriptionLabel: string;
    injectionWarning: string;
    loadingLive: string;
    noMatches: string;
    scannerTitle: string;
    scannerSubtitle: string;
    scannerConsent: string;
    scannerReadBtn: string;
    scannerClarityWarning: string;
    scannerNoColorRule: string;
    close: string;
    zoomIn: string;
    zoomOut: string;
    fullscreen: string;
    frontBackPhotos: string;
  }
> = {
  en: {
    heading: 'Medicines & Medical Devices Reference',
    subtitle:
      'Official NIH DailyMed & FDA packaging photos, verified prescribing labels, IV fluids, injections, syringes, and medical devices — for education only.',
    searchPlaceholder: 'Search medicine, generic, brand, manufacturer, device, or indication…',
    searchBtn: 'Search',
    clearBtn: 'Clear',
    allCategories: 'All 17 Categories',
    scanLabelBtn: 'Scan Medicine Label (OCR)',
    liveResultsHeading: 'Live NIH DailyMed Registry Results',
    curatedHeading: 'Verified Medicines & IV Fluids',
    devicesHeading: 'Syringes & Medical Devices',
    ivFluidSpotlight: 'Saline & IV Fluids — Individual Product Reference',
    syringeComparison: 'Syringe Capacities (1 mL, 2 mL, 3 mL, 5 mL, 10 mL)',
    safetyBanner:
      'Educational reference only: NEVER auto-prescribes medicines, generates personalized injection doses, or recommends IV infusion rates. Confirm everything with a licensed clinician or pharmacist.',
    infoUnavailable: 'Information unavailable',
    photoUnavailable: 'Information unavailable — authentic packaging photo unavailable',
    viewDetails: 'View Front/Back & Official Label',
    officialSource: 'Official Source',
    lastVerified: 'Last verified',
    prescriptionLabel: 'Prescription Status',
    injectionWarning:
      'Package strength does NOT equal your prescribed dose. Never self-inject or determine injection doses from symptoms.',
    loadingLive: 'Searching official NIH DailyMed registry…',
    noMatches: 'No verified products matched that search. Try a generic name (e.g., ceftriaxone, dextrose, albuterol).',
    scannerTitle: 'Medicine Label Scanner (OCR)',
    scannerSubtitle:
      'Capture or upload a clear photo of the printed label. Only legible text is extracted and cross-checked against NIH DailyMed.',
    scannerConsent:
      'I consent to send this label photo for one-time stateless OCR text extraction (not stored or retained).',
    scannerReadBtn: 'Read Printed Label',
    scannerClarityWarning: 'Label text appears unclear or incomplete — please capture a sharper, well-lit flat photo.',
    scannerNoColorRule:
      'Safety rule: Medicines are NEVER identified by pill color, liquid color, or bottle shape alone.',
    close: 'Close',
    zoomIn: 'Zoom In',
    zoomOut: 'Zoom Out',
    fullscreen: 'Full Screen',
    frontBackPhotos: 'Official Packaging Views (Front / Back / Side)',
  },
  te: {
    heading: 'మందులు మరియు వైద్య పరికరాల రిఫరెన్స్',
    subtitle:
      'అధికారిక NIH DailyMed & FDA ప్యాకేజింగ్ ఫోటోలు, ధృవీకరించబడిన లేబుళ్లు, IV ద్రవాలు, ఇంజెక్షన్లు, సిరంజీలు మరియు వైద్య పరికరాల సమాచారం — విద్యా అవసరాలకు మాత్రమే.',
    searchPlaceholder: 'మందు పేరు, జెనరిక్, బ్రాండ్, తయారీదారు, పరికరం లేదా ఉపయోగాన్ని వెతకండి…',
    searchBtn: 'వెతకండి',
    clearBtn: 'తొలగించండి',
    allCategories: 'అన్ని 17 విభాగాలు',
    scanLabelBtn: 'మందు లేబుల్ స్కాన్ (OCR)',
    liveResultsHeading: 'లైవ్ NIH DailyMed రిజిస్ట్రీ ఫలితాలు',
    curatedHeading: 'ధృవీకరించబడిన మందులు & IV ద్రవాలు',
    devicesHeading: 'సిరంజీలు & వైద్య పరికరాలు',
    ivFluidSpotlight: 'సెలైన్ & IV ద్రవాలు — ప్రత్యేక ఉత్పత్తుల సమాచారం',
    syringeComparison: 'సిరంజీ సామర్థ్యాలు (1 mL, 2 mL, 3 mL, 5 mL, 10 mL)',
    safetyBanner:
      'విద్యా సమాచారం మాత్రమే: ఈ యాప్ మందులను సూచించదు, వ్యక్తిగత ఇంజెక్షన్ మోతాదులను లేదా IV డ్రిప్ రేట్లను ఇవ్వదు. తప్పనిసరిగా డాక్టర్ లేదా ఫార్మసిస్ట్‌ను సంప్రదించండి.',
    infoUnavailable: 'సమాచారం అందుబాటులో లేదు',
    photoUnavailable: 'సమాచారం అందుబాటులో లేదు — అసలైన ప్యాకేజింగ్ ఫోటో లేదు',
    viewDetails: 'ఫ్రంట్/బ్యాక్ & అధికారిక లేబుల్ చూడండి',
    officialSource: 'అధికారిక మూలం',
    lastVerified: 'చివరిసారి ధృవీకరించబడింది',
    prescriptionLabel: 'ప్రిస్క్రిప్షన్ స్థితి',
    injectionWarning:
      'ప్యాకేజీపై ఉన్న స్ట్రెంత్ మీకు డాక్టర్ సూచించిన మోతాదు కాదు. లక్షణాలను బట్టి ఎప్పుడూ ఇంజెక్షన్లు తీసుకోకండి.',
    loadingLive: 'అధికారిక NIH DailyMed లో వెతుకుతోంది…',
    noMatches: 'ధృవీకరించబడిన ఉత్పత్తులు దొరకలేదు. జెనరిక్ పేరుతో ప్రయత్నించండి (ఉదా: dextrose, albuterol).',
    scannerTitle: 'మందు లేబుల్ స్కానర్ (OCR)',
    scannerSubtitle:
      'ముద్రించిన లేబుల్ యొక్క స్పష్టమైన ఫోటో తీయండి లేదా అప్‌లోడ్ చేయండి. స్పష్టమైన అక్షరాలను మాత్రమే చదివి DailyMed తో పోల్చుతుంది.',
    scannerConsent:
      'ఈ లేబుల్ ఫోటోను ఒకసారి మాత్రమే OCR కోసం పంపడానికి నేను అంగీకరిస్తున్నాను (ఇది నిల్వ చేయబడదు).',
    scannerReadBtn: 'లేబుల్ చదవండి',
    scannerClarityWarning: 'లేబుల్ అక్షరాలు స్పష్టంగా లేవు — దయచేసి మంచి వెలుతురులో స్పష్టమైన ఫోటో తీయండి.',
    scannerNoColorRule:
      'భద్రతా నియమం: మాత్రల రంగు, ద్రవం రంగు లేదా సీసా ఆకారం ద్వారా మందులను ఎప్పటికీ గుర్తించకూడదు.',
    close: 'మూసివేయి',
    zoomIn: 'పెంచండి',
    zoomOut: 'తగ్గించండి',
    fullscreen: 'ఫుల్ స్క్రీన్',
    frontBackPhotos: 'అధికారిక ప్యాకేజింగ్ చిత్రాలు (ముందు / వెనుక / పక్క)',
  },
};
