export type PharmacyUseClass = 'patient_use' | 'prescription_only' | 'hospital_use';

export type MedicineCategoryId =
  | 'tablets'
  | 'capsules'
  | 'syrups'
  | 'oral_solutions'
  | 'suspensions'
  | 'injections'
  | 'ampoules_vials'
  | 'iv_fluids'
  | 'saline_solutions'
  | 'creams_ointments'
  | 'eye_drops'
  | 'ear_drops'
  | 'nasal_preparations'
  | 'inhalers'
  | 'first_aid_supplies'
  | 'medical_devices'
  | 'surgical_supplies';

export interface MedicineCategoryMeta {
  id: MedicineCategoryId;
  label: string;
  defaultUseClass: PharmacyUseClass;
  hospitalUseOnly: boolean;
  safetyNote: string;
}

export const MEDICINE_CATEGORIES: MedicineCategoryMeta[] = [
  { id: 'tablets', label: 'Tablets', defaultUseClass: 'prescription_only', hospitalUseOnly: false, safetyNote: 'Confirm exact brand, strength, and prescribed dose before use.' },
  { id: 'capsules', label: 'Capsules', defaultUseClass: 'prescription_only', hospitalUseOnly: false, safetyNote: 'Swallow whole unless pharmacist or doctor states otherwise.' },
  { id: 'syrups', label: 'Syrups', defaultUseClass: 'patient_use', hospitalUseOnly: false, safetyNote: 'Use the provided measuring cup/spoon; verify strength per 5 mL.' },
  { id: 'oral_solutions', label: 'Oral liquids', defaultUseClass: 'patient_use', hospitalUseOnly: false, safetyNote: 'Mix oral powders/liquids strictly with the instructed clean water volume and use the supplied measuring device.' },
  { id: 'suspensions', label: 'Suspensions', defaultUseClass: 'prescription_only', hospitalUseOnly: false, safetyNote: 'Shake well before measuring; check expiry after reconstitution.' },
  { id: 'injections', label: 'Injections', defaultUseClass: 'hospital_use', hospitalUseOnly: true, safetyNote: 'Hospital/clinician administration only. No self-administration instructions or unrestricted checkout.' },
  { id: 'ampoules_vials', label: 'Ampoules and vials', defaultUseClass: 'hospital_use', hospitalUseOnly: true, safetyNote: 'Hospital/clinician use only. Requires licensed medical handling and cold-chain verification where applicable.' },
  { id: 'iv_fluids', label: 'IV fluids', defaultUseClass: 'hospital_use', hospitalUseOnly: true, safetyNote: 'Hospital-use intravenous fluids only. Must not be purchased or administered without medical supervision.' },
  { id: 'saline_solutions', label: 'Saline solutions', defaultUseClass: 'hospital_use', hospitalUseOnly: true, safetyNote: 'Distinguish external/nasal sterile saline from hospital IV saline bags. IV bags are clinician-use only.' },
  { id: 'creams_ointments', label: 'Creams and ointments', defaultUseClass: 'patient_use', hospitalUseOnly: false, safetyNote: 'External application only unless explicitly labeled otherwise.' },
  { id: 'eye_drops', label: 'Eye drops', defaultUseClass: 'prescription_only', hospitalUseOnly: false, safetyNote: 'Check sterility and discard date after opening. Do not touch dropper tip to eye.' },
  { id: 'ear_drops', label: 'Ear drops', defaultUseClass: 'prescription_only', hospitalUseOnly: false, safetyNote: 'Do not use if eardrum perforation is suspected without clinician examination.' },
  { id: 'nasal_preparations', label: 'Nasal preparations', defaultUseClass: 'patient_use', hospitalUseOnly: false, safetyNote: 'Verify whether decongestant sprays have a short-term day limit to avoid rebound congestion.' },
  { id: 'inhalers', label: 'Inhalers', defaultUseClass: 'prescription_only', hospitalUseOnly: false, safetyNote: 'Confirm exact device type and spacer technique with a doctor or pharmacist.' },
  { id: 'first_aid_supplies', label: 'First-aid supplies', defaultUseClass: 'patient_use', hospitalUseOnly: false, safetyNote: 'For minor superficial care only; deep wounds or heavy bleeding require emergency care.' },
  { id: 'medical_devices', label: 'Medical devices', defaultUseClass: 'patient_use', hospitalUseOnly: false, safetyNote: 'Use CDSCO-compliant devices and verify calibration/warranty with authorized sellers.' },
  { id: 'surgical_supplies', label: 'Surgical supplies', defaultUseClass: 'hospital_use', hospitalUseOnly: true, safetyNote: 'Primarily hospital/clinical procurement. Verify sterile packaging integrity before use.' },
];

export interface BodySystemLibraryEntry {
  id: string;
  label: string;
  regionId: string;
  preferredLayer: 'bones' | 'muscles' | 'nerves' | 'skin' | 'organs' | 'vessels';
  educationalSummary: string;
  commonFormulationsNote: string;
  safetyBoundary: string;
}

export const BODY_SYSTEM_MEDICINE_LIBRARY: BodySystemLibraryEntry[] = [
  { id: 'brain_nerves', label: 'Brain and nervous system', regionId: 'head', preferredLayer: 'nerves', educationalSummary: 'Covers neurological pain, migraine, seizure-care, and nerve-pathway medicine classes discussed during specialist review.', commonFormulationsNote: 'Tablets, capsules, oral liquids, and clinician-supervised injections.', safetyBoundary: 'Sudden weakness, confusion, or severe headache is an emergency (Call 112).' },
  { id: 'heart_circulation', label: 'Heart and circulation', regionId: 'chest', preferredLayer: 'vessels', educationalSummary: 'Educational overview of cardiovascular, blood-pressure, and circulation therapy classes requiring ongoing physician monitoring.', commonFormulationsNote: 'Strictly prescribed tablets/capsules; emergency vials are hospital-use only.', safetyBoundary: 'Never start, stop, or adjust heart/blood-pressure medicines without a doctor.' },
  { id: 'respiratory', label: 'Respiratory system', regionId: 'chest', preferredLayer: 'organs', educationalSummary: 'Information on inhalation devices, cough/airway comfort preparations, and clinician-prescribed respiratory therapies.', commonFormulationsNote: 'Inhalers, nasal preparations, syrups, tablets, and hospital nebulizer solutions.', safetyBoundary: 'Difficulty breathing, blue lips, or rapid worsening requires immediate emergency care (112).' },
  { id: 'digestive', label: 'Digestive system', regionId: 'abdomen', preferredLayer: 'organs', educationalSummary: 'Covers oral rehydration salts, acid-management classes, and gastrointestinal prescription categories.', commonFormulationsNote: 'Oral solutions (ORS), suspensions, tablets, capsules.', safetyBoundary: 'Severe abdominal pain, persistent vomiting, or blood in stool needs urgent clinical care.' },
  { id: 'liver', label: 'Liver', regionId: 'abdomen', preferredLayer: 'organs', educationalSummary: 'Highlights why liver function matters for safe medicine dosing and avoiding duplicate paracetamol/NSAID ingredients.', commonFormulationsNote: 'Clinician-guided formulations only; review liver warnings on every label.', safetyBoundary: 'Jaundice (yellow eyes/skin) or dark urine warrants prompt medical assessment.' },
  { id: 'kidneys', label: 'Kidneys', regionId: 'back', preferredLayer: 'organs', educationalSummary: 'Explains why kidney health determines safe dose adjustments and why NSAIDs/electrolytes need medical review.', commonFormulationsNote: 'Oral fluids and physician-adjusted prescription medicines.', safetyBoundary: 'Reduced urine output, sudden swelling, or severe flank pain requires medical review.' },
  { id: 'bones_joints_muscles', label: 'Bones, joints, and muscles', regionId: 'knee_right', preferredLayer: 'bones', educationalSummary: 'Covers musculoskeletal reference classes including topical gels, oral pain/inflammation references, and braces.', commonFormulationsNote: 'Topical creams/ointments, tablets, first-aid wraps, orthopedic devices.', safetyBoundary: 'An app or photo cannot rule out fractures or torn ligaments; seek X-ray evaluation.' },
  { id: 'skin', label: 'Skin', regionId: 'hand_right', preferredLayer: 'skin', educationalSummary: 'Educational guide to external antiseptics, barrier creams, rash-care categories, and dressing supplies.', commonFormulationsNote: 'Creams, ointments, topical solutions, sterile first-aid dressings.', safetyBoundary: 'Spreading redness, fever, pus, or rapid facial/lip swelling requires prompt care.' },
  { id: 'eyes_ent', label: 'Eyes and ENT', regionId: 'eyes', preferredLayer: 'organs', educationalSummary: 'Explains sterile eye drops, ear drops, and nasal preparation categories and contamination prevention.', commonFormulationsNote: 'Eye drops, ear drops, nasal sprays/saline.', safetyBoundary: 'Never place ear drops into eyes or use leftover drops without clinician advice.' },
  { id: 'endocrine', label: 'Endocrine system', regionId: 'neck', preferredLayer: 'organs', educationalSummary: 'Covers hormone, thyroid, and blood-glucose care classes that require laboratory monitoring.', commonFormulationsNote: 'Prescribed tablets, monitoring devices, clinician-guided injectables.', safetyBoundary: 'Never alter insulin or thyroid prescriptions without consulting your physician.' },
  { id: 'dental', label: 'Dental care', regionId: 'mouth', preferredLayer: 'bones', educationalSummary: 'Overview of oral-hygiene antiseptics, mouth rinses, and dentist-prescribed pain/infection care.', commonFormulationsNote: 'Oral rinses, gels, dentist-prescribed tablets.', safetyBoundary: 'Facial swelling, fever, or trouble swallowing after tooth pain needs urgent evaluation.' },
  { id: 'other_clinical', label: 'Other clinically reviewed categories', regionId: 'abdomen', preferredLayer: 'overview' as unknown as 'organs', educationalSummary: 'Covers supportive first-aid items, diagnostic medical devices, and hospital-only surgical/IV supplies.', commonFormulationsNote: 'First-aid supplies, medical devices, surgical & IV supplies (hospital-use locked).', safetyBoundary: 'Always confirm indications with a registered doctor or licensed pharmacist.' },
];

export interface OfficialPharmacySource {
  id: 'nppa' | 'jan_aushadhi' | 'cdsco' | 'nlem' | 'partner_feeds';
  name: string;
  url: string;
  purpose: string;
  liveApiStatus: 'reference_link_only' | 'dataset_import_supported' | 'partner_pending';
  statusLabel: string;
  licenseNote: string;
}

export const OFFICIAL_PHARMACY_SOURCES: OfficialPharmacySource[] = [
  {
    id: 'nppa',
    name: 'NPPA Pharma Sahi Daam',
    url: 'https://nppa.gov.in/en/pharma_sahi_daam',
    purpose: 'Official Indian Government ceiling price & MRP reference portal for scheduled/non-scheduled medicines.',
    liveApiStatus: 'reference_link_only',
    statusLabel: 'Official outbound lookup (no live public API connected)',
    licenseNote: 'Verify current notified MRP directly on nppa.gov.in before purchasing.',
  },
  {
    id: 'jan_aushadhi',
    name: 'PMBI Jan Aushadhi',
    url: 'https://janaushadhi.gov.in/',
    purpose: 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana generic medicine catalog & Kendra locator.',
    liveApiStatus: 'reference_link_only',
    statusLabel: 'Official outbound lookup (live Kendra inventory not connected)',
    licenseNote: 'Use only with physician/pharmacist confirmation when switching from a prescribed brand.',
  },
  {
    id: 'cdsco',
    name: 'CDSCO (Central Drugs Standard Control Organisation)',
    url: 'https://cdsco.gov.in/',
    purpose: 'India’s national regulatory authority for drug approvals, safety alerts, and medical device standards.',
    liveApiStatus: 'reference_link_only',
    statusLabel: 'Official regulatory portal (no automated live feed connected)',
    licenseNote: 'Check CDSCO notices for regulatory approvals and drug safety alerts.',
  },
  {
    id: 'nlem',
    name: 'NLEM (National List of Essential Medicines)',
    url: 'https://www.nhp.gov.in/national-list-of-essential-medicines_pg',
    purpose: 'Official Government of India essential medicines reference list maintained with MoHFW & NPPA.',
    liveApiStatus: 'reference_link_only',
    statusLabel: 'Official reference portal (no live API connected)',
    licenseNote: 'Essential medicine status does not replace a clinician’s prescription or dosing advice.',
  },
  {
    id: 'partner_feeds',
    name: 'Authorized Licensed Pharmacy & Manufacturer Feeds',
    url: '',
    purpose: 'Accepts user/partner-supplied licensed CSV, TSV, or JSON datasets with source attribution & deduplication.',
    liveApiStatus: 'dataset_import_supported',
    statusLabel: 'Import pipeline ready (0 live commercial partner feeds active)',
    licenseNote: 'Only import datasets you are lawfully licensed to use. Unverified claims are rejected.',
  },
];

export const UNAVAILABLE_PRICE_COPY = 'Current selling price unavailable.';

export interface PharmacyMedicineRecord {
  id: string;
  dedupeKey: string;
  brandName: string;
  genericName: string;
  composition: string;
  productStrength: string;
  dosageForm: string;
  categoryId: MedicineCategoryId;
  packQuantity: string;
  manufacturer: string;
  barcodeGtin?: string;
  useClass: PharmacyUseClass;
  prescriptionRequired: boolean;
  isControlledDrug: boolean;
  approvedInfo: string;
  safetyInfo: string;
  imageUrl?: string | null;
  imageMatchStatus?: 'exact_brand' | 'verified_generic_reference' | 'unavailable';
  mrpInr: number | null;
  mrpSourceName?: string;
  mrpSourceUrl?: string;
  recordOrigin: 'educational_reference' | 'imported_dataset' | 'licensed_partner_feed';
  sourceName: string;
  sourceUrl?: string;
  approvalStatus: 'unverified' | 'cdsco_referenced' | 'partner_verified';
  lastUpdatedAt: string;
  therapeuticSystemId?: string;
}

export interface VerifiedSellerOffer {
  id: string;
  medicineId: string;
  brandName: string;
  productStrength: string;
  dosageForm: string;
  packQuantity: string;
  sellerName: string;
  sellingPriceInr: number;
  deliveryChargeInr: number;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock' | 'unverified';
  sourceName: string;
  lastUpdatedAt: string;
  verified: boolean;
}

export interface LikeForLikeComparisonResult {
  hasLiveSellerPrices: boolean;
  message: string;
  referenceMrpInr: number | null;
  referenceMrpSource: string | null;
  comparableOffers: Array<
    VerifiedSellerOffer & {
      totalPayableInr: number;
      savingsVsMrpInr: number | null;
    }
  >;
  skippedNonComparableCount: number;
  officialLinks: { label: string; url: string }[];
}

export interface PharmacyDataImportLog {
  id: string;
  fileName: string;
  format: 'csv' | 'tsv' | 'json';
  sourceName: string;
  sourceUrl?: string;
  totalRows: number;
  importedCount: number;
  dedupedCount: number;
  rejectedCount: number;
  errors: string[];
  importedAt: string;
}

export interface PharmacyOrderDraft {
  id: string;
  createdAt: string;
  partnerName: string;
  partnerAddress?: string;
  partnerPhone?: string | null;
  fulfillmentMode: 'pickup' | 'delivery' | 'hospital_inquiry';
  items: Array<{
    medicineName: string;
    genericName?: string;
    productStrength: string;
    dosageForm: string;
    packQuantity?: string;
    quantity: number;
    useClass: PharmacyUseClass;
    prescribedOriginalName?: string;
    substitutionRequested: false;
  }>;
  status: 'inquiry_draft' | 'awaiting_pharmacy_confirmation' | 'pharmacist_review_required' | 'cancelled';
  paymentStatus: 'not_applicable_inquiry' | 'unconnected_gateway';
  prescriptionRef?: string;
  consentGranted: true;
  patientNote: string;
}

export type NearbyPharmacyFilter = 'all' | 'retail' | 'hospital' | 'jan_aushadhi' | 'verified_24h';

export interface NearbyPharmacyPlace {
  id: string;
  name: string;
  address: string;
  location: { lat: number; lng: number };
  phone: string | null;
  openNow: boolean | null;
  openingHoursText: string[];
  googleMapsUri: string | null;
  photoUrl: string | null;
  category: Exclude<NearbyPharmacyFilter, 'all'>;
  isVerified24h: boolean;
  straightLineKm: number | null;
  sourceLabel: string;
}
