export type RecordSource =
  | 'user_manual'
  | 'ocr_extracted'
  | 'verified_api'
  | 'sample_demo';

export type VerificationStatus =
  | 'unverified'
  | 'user_confirmed'
  | 'clinician_verified'
  | 'integration_verified'
  | 'demo_illustrative';

export type ConsentStatus = 'not_requested' | 'granted' | 'declined';

export interface JourneyRecordMeta {
  id: string;
  ownerId: string;
  patientProfileId: string;
  createdAt: string;
  updatedAt: string;
  source: RecordSource;
  verificationStatus: VerificationStatus;
  consentStatus: ConsentStatus;
  isDemo: boolean;
  schemaVersion: number;
}

export interface PatientProfileRecord extends JourneyRecordMeta {
  fullName: string;
  age?: number;
  relationLabel: string; // e.g., 'Self', 'Mother', 'Father', 'Child'
  preferredLanguage: string;
  mobilityNotes?: string;
  allergiesNote?: string;
}

// ---------- 1. Smart OP Queue Tracker ----------
export type QueueTrackingMode = 'manual' | 'integration_unavailable';

export interface OpQueueRecord extends JourneyRecordMeta {
  linkedOpId?: string;
  hospitalName: string;
  department: string;
  doctorName: string;
  tokenNumber: string;
  visitDate: string; // YYYY-MM-DD
  mode: QueueTrackingMode;
  status:
    | 'scheduled'
    | 'checked_in'
    | 'waiting'
    | 'called'
    | 'in_consultation'
    | 'completed'
    | 'missed'
    | 'cancelled';
  currentlyServingToken: string;
  checkedInAt?: string;
  estimatedWaitNote: string; // User-entered or hospital-stated only; never fabricated
  notes: string;
}

// ---------- 2. Hospital Journey Tracker (12 customizable stages) ----------
export const DEFAULT_JOURNEY_STAGES = [
  'Pre-visit preparation',
  'Travel to hospital',
  'Registration / OP counter',
  'Department waiting area',
  'Vital signs / triage',
  'Doctor consultation',
  'Lab / diagnostic tests',
  'Test results / report collection',
  'Prescription / pharmacy',
  'Billing / insurance desk',
  'Discharge / departure',
  'Follow-up care',
] as const;

export type JourneyStageStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';

export interface HospitalJourneyStage {
  id: string;
  label: string;
  status: JourneyStageStatus;
  updatedAt?: string;
  locationNote?: string; // User-entered room/floor/counter
  note?: string;
  custom?: boolean;
}

export interface HospitalJourneyRecord extends JourneyRecordMeta {
  linkedOpId?: string;
  title: string;
  hospitalName: string;
  visitDate: string;
  department: string;
  compassMode: 'manual' | 'live_unavailable';
  currentStageId: string;
  stages: HospitalJourneyStage[];
}

// ---------- 3. Discharge Companion ----------
export interface DischargeChecklistItem {
  id: string;
  text: string;
  category: 'medicine' | 'warning_sign' | 'followup' | 'activity' | 'document' | 'other';
  sourceQuote?: string; // Verbatim text copied/extracted from discharge sheet
  confirmedByPatient: boolean;
  completed: boolean;
  dueDate?: string;
}

export interface DischargeRecord extends JourneyRecordMeta {
  hospitalName: string;
  dischargeDate: string;
  doctorName: string;
  department: string;
  rawSummaryText: string; // User-entered or OCR discharge text
  redFlagsDocumented: string; // Strictly verbatim from hospital sheet
  followUpDate?: string;
  followUpNotes: string;
  checklist: DischargeChecklistItem[];
  attachedBlobId?: string;
  attachedFileName?: string;
}

// ---------- 4. Hospital Bill Decoder ----------
export type BillLineCategory =
  | 'consultation'
  | 'room'
  | 'diagnostics'
  | 'pharmacy'
  | 'procedure'
  | 'consumables'
  | 'nursing'
  | 'other';

export interface BillLineItem {
  id: string;
  description: string;
  category: BillLineCategory;
  quantity: number;
  unitPriceMinor: number; // Integer paise/cents
  discountMinor: number; // Integer paise/cents
  taxMinor: number; // Integer paise/cents
  date?: string;
  flaggedDuplicate?: boolean;
  note?: string;
}

export interface HospitalBillRecord extends JourneyRecordMeta {
  hospitalName: string;
  billNumber: string;
  billDate: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  statedTotalMinor?: number; // Printed grand total on the bill (for reconciliation)
  items: BillLineItem[];
  paidMinor: number;
  notes: string;
  attachedBlobId?: string;
  attachedFileName?: string;
}

// ---------- 5. Insurance Claim Tracker ----------
export type InsuranceClaimStatus =
  | 'preparing'
  | 'pre_auth_submitted'
  | 'submitted'
  | 'query_raised'
  | 'approved'
  | 'partially_approved'
  | 'rejected'
  | 'settled';

export interface InsuranceClaimRecord extends JourneyRecordMeta {
  schemeOrInsurer: string;
  isGovtScheme: boolean;
  policyNumberMasked: string; // Never store raw full policy/Aadhaar numbers
  claimRef: string;
  hospitalName: string;
  admissionDate?: string;
  dischargeDate?: string;
  claimedAmountMinor: number;
  approvedAmountMinor: number;
  currency: 'INR' | 'USD';
  status: InsuranceClaimStatus;
  checklist: {
    dischargeSummary: boolean;
    finalBill: boolean;
    paymentReceipts: boolean;
    labReports: boolean;
    prescriptions: boolean;
    idProofConfirmed: boolean;
  };
  queryNotes: string;
  nextActionDate?: string;
}

// ---------- 6. Doctor Referral Tracker ----------
export type ReferralStatus =
  | 'pending_appointment'
  | 'appointment_scheduled'
  | 'visited'
  | 'completed'
  | 'cancelled';

export interface DoctorReferralRecord extends JourneyRecordMeta {
  referringDoctor: string;
  referringHospital: string;
  referredToDoctor: string;
  referredToSpecialty: string;
  referredToHospital: string;
  referralDate: string;
  reason: string;
  urgencyNote: string; // Verbatim from clinician note only
  status: ReferralStatus;
  followUpDate?: string;
  attachedBlobId?: string;
  attachedFileName?: string;
}

// ---------- 7. Medical Certificate Organizer ----------
export type CertificateKind =
  | 'medical_certificate_official'
  | 'fitness_certificate_official'
  | 'leave_application_draft'
  | 'travel_concession_draft';

export interface MedicalCertificateRecord extends JourneyRecordMeta {
  kind: CertificateKind;
  title: string;
  issuerOrRecipient: string;
  issueDate: string;
  validFrom?: string;
  validTo?: string;
  referenceNumber?: string;
  bodyText: string; // Official metadata note OR editable user draft
  isOfficialSignedDocument: boolean;
  attachedBlobId?: string;
  attachedFileName?: string;
}

// ---------- 8. Pending Medical Report Tracker ----------
export type PendingReportStatus =
  | 'sample_given'
  | 'processing'
  | 'expected'
  | 'delayed'
  | 'ready'
  | 'collected';

export interface PendingReportRecord extends JourneyRecordMeta {
  testName: string;
  labOrHospitalName: string;
  orderedByDoctor?: string;
  sampleGivenDate: string;
  expectedDate?: string; // User-entered from lab slip ONLY — never invented
  receiptNumber?: string;
  status: PendingReportStatus;
  notes: string;
  reminderAddedToCalendar?: boolean;
}

// ---------- 9. Test Preparation Assistant ----------
export interface TestPrepRecord extends JourneyRecordMeta {
  testName: string;
  scheduledDate?: string;
  scheduledTime?: string;
  labOrHospitalName: string;
  clinicianInstructionsVerbatim: string; // Strictly verbatim from hospital/lab slip
  instructionConfirmedByUser: boolean;
  bringDocumentsNote: string;
  reminderAddedToCalendar?: boolean;
}

// ---------- 10. Medical Report Timeline / Comparison ----------
export interface MedicalReportComparisonEntry extends JourneyRecordMeta {
  testName: string;
  valueNumeric: number;
  valueText: string;
  unit: string;
  methodOrSample: string;
  labName: string;
  reportDate: string; // YYYY-MM-DD
  refRangeLow?: number; // Printed on lab report ONLY
  refRangeHigh?: number; // Printed on lab report ONLY
  refRangeText?: string; // Verbatim printed range
  sourceFileName?: string;
  notes?: string;
}

// ---------- 11. Doctor Visit Brief ----------
export interface DoctorVisitBriefRecord extends JourneyRecordMeta {
  regionId: string;
  regionName: string;
  laterality: 'left' | 'right' | 'center' | 'bilateral' | 'unspecified';
  chiefConcern: string;
  symptoms: string;
  onsetAndDuration: string;
  severityNote: string;
  medicalHistory: string;
  allergies: string;
  currentMedicines: string;
  attachedReportRefs: string[]; // IDs/labels only
  attachedPrescriptionRefs: string[]; // IDs/labels only
  questionsForDoctor: string[];
  preferredLanguage: string;
}

// ---------- 12. Patient Voice Bridge ----------
export interface VoiceBridgeEntry extends JourneyRecordMeta {
  sourceLang: string;
  targetLang: string;
  originalText: string;
  translatedText: string;
  translationProvider: 'server_api' | 'manual_fallback' | 'unchanged';
  userCorrected: boolean;
  confirmedByPatient: boolean;
  selectedRegionId?: string;
  direction: 'patient_to_doctor' | 'doctor_to_patient';
}

// ---------- 13. Private Local Document Blob ----------
export interface LocalDocumentBlobMeta {
  id: string;
  ownerId: string;
  patientProfileId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  category: 'discharge' | 'bill' | 'referral' | 'certificate' | 'report' | 'prescription' | 'other';
}

// ---------- 14. Aggregate State ----------
export interface PatientJourneyDatabase {
  schemaVersion: number;
  activeProfileId: string;
  profiles: PatientProfileRecord[];
  opQueues: OpQueueRecord[];
  hospitalJourneys: HospitalJourneyRecord[];
  discharges: DischargeRecord[];
  bills: HospitalBillRecord[];
  insuranceClaims: InsuranceClaimRecord[];
  referrals: DoctorReferralRecord[];
  certificates: MedicalCertificateRecord[];
  pendingReports: PendingReportRecord[];
  testPreps: TestPrepRecord[];
  reportTimeline: MedicalReportComparisonEntry[];
  visitBriefs: DoctorVisitBriefRecord[];
  voiceBridgeHistory: VoiceBridgeEntry[];
}
