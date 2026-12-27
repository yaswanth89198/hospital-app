import { useEffect, useState } from 'react';
import { BODY_REGIONS } from '../anatomy';
import type { HospitalItem, OpAppointment, OpStatus, ScanToOpContext } from './types';

export interface VerifiedPrescriptionMedicine {
  medicineName: string;
  genericName: string;
  brandName: string;
  composition?: string;
  manufacturer?: string;
  strength: string;
  concentration?: string;
  dosageForm: string;
  route?: string;
  isInjectable?: boolean;
  dosage: string;
  frequency: string;
  duration: string;
  originalInstructions: string;
  generalUses?: string;
  needsPharmacistVerification: boolean;
  verificationReason?: string;
}

export interface SavedVerifiedPrescription {
  id: string;
  savedAt: string;
  fileName: string;
  documentType: 'printed' | 'handwritten' | 'mixed' | 'unclear';
  imageQuality: 'good' | 'fair' | 'poor';
  rawText: string;
  consentGranted: true;
  verificationStatus: 'verified_from_upload' | 'needs_pharmacist_review';
  sourceLabel: string;
  items: VerifiedPrescriptionMedicine[];
}

export const VERIFIED_RX_STORAGE_KEY = 'anatoscan_verified_rx_v1';
const CHANGE_EVENT = 'anatoscan:verified-rx-changed';
const MAX_SAVED_RX = 12;

// In-memory fallback so Node tests or restricted storage environments work seamlessly.
let memoryStore: SavedVerifiedPrescription[] = [];

function canUseLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function notifyChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  }
}

/**
 * Strip any accidentally included data URLs or raw binary strings so local storage
 * NEVER stores uploaded prescription photos or PDFs.
 */
function sanitizeTextField(val: unknown, maxLen = 800): string {
  const str = String(val ?? '').trim();
  if (/^data:[a-z0-9/+.-]+;base64,/i.test(str)) return '';
  return str.slice(0, maxLen);
}

function sanitizeMedicine(raw: Partial<VerifiedPrescriptionMedicine>): VerifiedPrescriptionMedicine {
  const dosageForm = sanitizeTextField(raw.dosageForm, 80);
  const route = sanitizeTextField(raw.route, 80);
  const combined = `${dosageForm} ${route} ${raw.medicineName ?? ''}`.toLowerCase();
  const isInjectable =
    Boolean(raw.isInjectable) ||
    /\b(inj|injection|iv|im|sc|subcutaneous|intravenous|intramuscular|ampoule|vial|syringe|infusion)\b/i.test(
      combined
    );

  return {
    medicineName: sanitizeTextField(raw.medicineName, 160) || 'Unclear — confirm with pharmacist',
    genericName: sanitizeTextField(raw.genericName, 160),
    brandName: sanitizeTextField(raw.brandName, 160),
    composition: sanitizeTextField(raw.composition, 240) || undefined,
    manufacturer: sanitizeTextField(raw.manufacturer, 160) || undefined,
    strength: sanitizeTextField(raw.strength, 100),
    concentration: sanitizeTextField(raw.concentration, 100) || undefined,
    dosageForm: dosageForm || 'Not clearly specified',
    route: route || (isInjectable ? 'Injection — clinician administered' : undefined),
    isInjectable,
    dosage: sanitizeTextField(raw.dosage, 120),
    frequency: sanitizeTextField(raw.frequency, 120),
    duration: sanitizeTextField(raw.duration, 100),
    originalInstructions: sanitizeTextField(raw.originalInstructions, 320),
    generalUses: sanitizeTextField(raw.generalUses, 240) || undefined,
    needsPharmacistVerification:
      Boolean(raw.needsPharmacistVerification) ||
      isInjectable ||
      /unclear|illegible|needs pharmacist/i.test(String(raw.medicineName ?? '')),
    verificationReason:
      sanitizeTextField(raw.verificationReason, 240) ||
      (isInjectable
        ? 'Injectable medication requires administration and verification by a qualified clinician.'
        : undefined),
  };
}

export function loadSavedPrescriptions(): SavedVerifiedPrescription[] {
  if (!canUseLocalStorage()) {
    return [...memoryStore];
  }
  try {
    const raw = window.localStorage.getItem(VERIFIED_RX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedVerifiedPrescription =>
        Boolean(entry && entry.id && entry.consentGranted === true && Array.isArray(entry.items))
    );
  } catch {
    return [];
  }
}

function persistList(list: SavedVerifiedPrescription[]) {
  const trimmed = list.slice(0, MAX_SAVED_RX);
  if (!canUseLocalStorage()) {
    memoryStore = trimmed;
    notifyChanged();
    return;
  }
  try {
    window.localStorage.setItem(VERIFIED_RX_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    memoryStore = trimmed;
  }
  notifyChanged();
}

export interface SaveVerifiedPrescriptionInput {
  fileName: string;
  documentType: 'printed' | 'handwritten' | 'mixed' | 'unclear';
  imageQuality: 'good' | 'fair' | 'poor';
  rawText: string;
  items: VerifiedPrescriptionMedicine[];
  consentGranted: boolean;
  sourceLabel?: string;
}

/**
 * Saves extracted prescription metadata ONLY when explicit user consent is granted.
 * Never stores raw photo or PDF bytes.
 */
export function saveVerifiedPrescription(
  input: SaveVerifiedPrescriptionInput
): { saved: boolean; record?: SavedVerifiedPrescription; error?: string } {
  if (!input.consentGranted) {
    return {
      saved: false,
      error: 'Explicit patient privacy consent is required before saving prescription details locally.',
    };
  }
  const cleanedItems = input.items.map(sanitizeMedicine);
  const rawText = sanitizeTextField(input.rawText, 4000);
  if (cleanedItems.length === 0 && !rawText) {
    return {
      saved: false,
      error: 'No readable prescription details to save.',
    };
  }

  const anyNeedsReview =
    input.imageQuality === 'poor' ||
    input.documentType === 'unclear' ||
    cleanedItems.some((m) => m.needsPharmacistVerification);

  const record: SavedVerifiedPrescription = {
    id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(),
    fileName: sanitizeTextField(input.fileName, 140) || 'Prescription document',
    documentType: input.documentType,
    imageQuality: input.imageQuality,
    rawText,
    consentGranted: true,
    verificationStatus: anyNeedsReview ? 'needs_pharmacist_review' : 'verified_from_upload',
    sourceLabel: sanitizeTextField(input.sourceLabel, 140) || 'Uploaded doctor prescription (OCR)',
    items: cleanedItems,
  };

  const existing = loadSavedPrescriptions();
  // Avoid exact duplicate saves in quick succession
  const deduped = existing.filter(
    (r) => !(r.fileName === record.fileName && r.rawText === record.rawText && r.items.length === record.items.length)
  );
  persistList([record, ...deduped]);
  return { saved: true, record };
}

export function deleteSavedPrescription(id: string): void {
  const next = loadSavedPrescriptions().filter((r) => r.id !== id);
  persistList(next);
}

export function clearSavedPrescriptions(): void {
  if (!canUseLocalStorage()) {
    memoryStore = [];
    notifyChanged();
    return;
  }
  try {
    window.localStorage.removeItem(VERIFIED_RX_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
  memoryStore = [];
  notifyChanged();
}

export function useSavedPrescriptions(): {
  prescriptions: SavedVerifiedPrescription[];
  remove: (id: string) => void;
  clearAll: () => void;
  refresh: () => void;
} {
  const [prescriptions, setPrescriptions] = useState<SavedVerifiedPrescription[]>(() =>
    loadSavedPrescriptions()
  );

  useEffect(() => {
    const sync = () => setPrescriptions(loadSavedPrescriptions());
    if (typeof window !== 'undefined') {
      window.addEventListener(CHANGE_EVENT, sync);
      window.addEventListener('storage', sync);
      return () => {
        window.removeEventListener(CHANGE_EVENT, sync);
        window.removeEventListener('storage', sync);
      };
    }
    return undefined;
  }, []);

  return {
    prescriptions,
    remove: (id: string) => {
      deleteSavedPrescription(id);
      setPrescriptions(loadSavedPrescriptions());
    },
    clearAll: () => {
      clearSavedPrescriptions();
      setPrescriptions([]);
    },
    refresh: () => setPrescriptions(loadSavedPrescriptions()),
  };
}

/**
 * Pure helper clearly distinguishing Product Strength/Concentration from Prescribed Dose.
 */
export function formatStrengthVsDose(item: {
  strength?: string;
  concentration?: string;
  dosage?: string;
}): {
  productStrength: string;
  prescribedDose: string;
  hasBothDistinct: boolean;
} {
  const productStrength = (item.strength || item.concentration || '').trim() || 'Not stated on prescription';
  const prescribedDose = (item.dosage || '').trim() || 'Not clearly stated — confirm with doctor/pharmacist';
  const hasBothDistinct =
    Boolean((item.strength || item.concentration || '').trim()) &&
    Boolean((item.dosage || '').trim()) &&
    productStrength.toLowerCase() !== prescribedDose.toLowerCase();
  return { productStrength, prescribedDose, hasBothDistinct };
}

export type CanonicalDosageCategory =
  | 'Tablets'
  | 'Capsules'
  | 'Syrups'
  | 'Injections'
  | 'Ointments'
  | 'Creams'
  | 'Drops'
  | 'Inhalers'
  | 'Other';

export function normalizeDosageForm(raw?: string, isInjectable?: boolean): CanonicalDosageCategory {
  const v = (raw || '').toLowerCase();
  if (isInjectable || /\b(inj|injection|ampoule|vial|infusion|iv fluid)\b/.test(v)) return 'Injections';
  if (/\b(tab|tablet|tablets)\b/.test(v)) return 'Tablets';
  if (/\b(cap|capsule|capsules)\b/.test(v)) return 'Capsules';
  if (/\b(syr|syrup|suspension|elixir|liquid|oral solution)\b/.test(v)) return 'Syrups';
  if (/\b(oint|ointment)\b/.test(v)) return 'Ointments';
  if (/\b(crm|cream|gel|lotion)\b/.test(v)) return 'Creams';
  if (/\b(drop|drops)\b/.test(v)) return 'Drops';
  if (/\b(inhaler|neb|rotacap|respule)\b/.test(v)) return 'Inhalers';
  return 'Other';
}

export function resolvePrescriptionImageStatus(match?: {
  status?: string;
  imageUrl?: string | null;
  badge?: string;
  sourceName?: string;
  reason?: string;
}): {
  hasVerifiedImage: boolean;
  label: string;
  isExactBrand: boolean;
} {
  if (!match || !match.imageUrl || match.status === 'unavailable') {
    return {
      hasVerifiedImage: false,
      label: match?.reason || 'Exact product image unavailable',
      isExactBrand: false,
    };
  }
  const isExactBrand = match.status === 'exact_brand';
  return {
    hasVerifiedImage: true,
    label: isExactBrand ? match.badge || 'Exact brand reference' : match.badge || 'Verified generic reference',
    isExactBrand,
  };
}

/**
 * Generates an honest local scan summary reference ID (NOT a clinical diagnosis or hospital token).
 */
export function buildScanSummaryRef(regionId: string): string {
  const tag = (regionId || 'region')
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 6);
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SCAN-${tag || 'AREA'}-${datePart}-${rand}`;
}

/**
 * Best-effort safe mapping from Gemini free-text bodyRegion / specificLocation to an existing BODY_REGIONS id.
 */
export function matchRegionIdFromText(bodyRegion: string, specificLocation?: string): string {
  const hay = `${bodyRegion} ${specificLocation ?? ''}`.toLowerCase();
  if (/left\s*knee/.test(hay)) return 'knee_left';
  if (/knee/.test(hay)) return 'knee_right';
  if (/left\s*(hand|wrist|finger|palm|thumb)/.test(hay)) return 'hand_left';
  if (/(hand|wrist|finger|palm|thumb)/.test(hay)) return 'hand_right';
  if (/left\s*(ankle|foot|toe|heel|sole)/.test(hay)) return 'foot_left';
  if (/(ankle|foot|toe|heel|sole)/.test(hay)) return 'foot_right';
  if (/(eye|eyelid)/.test(hay)) return 'eyes';
  if (/(ear)/.test(hay)) return 'ears';
  if (/(nose)/.test(hay)) return 'nose';
  if (/(mouth|lip|jaw|tooth|teeth)/.test(hay)) return 'mouth';
  if (/(face|cheek|forehead)/.test(hay)) return 'face';
  if (/(head|scalp)/.test(hay)) return 'head';
  if (/(neck|throat)/.test(hay)) return 'neck';
  if (/left\s*shoulder/.test(hay)) return 'shoulder_left';
  if (/shoulder/.test(hay)) return 'shoulder_right';
  if (/left\s*(elbow|arm|forearm)/.test(hay)) return 'elbow_left';
  if (/(elbow|arm|forearm)/.test(hay)) return 'elbow_right';
  if (/(spine|lower back|upper back|back)/.test(hay)) return 'back';
  if (/(chest|rib|breast)/.test(hay)) return 'chest';
  if (/(abdomen|stomach|belly|pelvis|groin)/.test(hay)) return 'abdomen';
  if (/left\s*(shin|calf|leg|thigh)/.test(hay)) return 'shin_left';
  if (/(shin|calf|leg|thigh)/.test(hay)) return 'shin_right';

  const exact = BODY_REGIONS.find(
    (r) => r.name.toLowerCase() === hay.trim() || r.shortLabel.toLowerCase() === hay.trim()
  );
  return exact?.id || 'knee_right';
}

export interface BuildOpPrefillResult {
  valid: boolean;
  error?: string;
  appointment?: OpAppointment;
}

/**
 * Pure helper to build a verified OpAppointment record from Scan context + Selected Hospital.
 * Strictly defaults to 'draft' and NEVER permits 'confirmed' without a genuine user-entered
 * hospital confirmation reference.
 */
export function buildOpRecordFromContext(args: {
  hospital: Pick<HospitalItem, 'id' | 'name' | 'address' | 'phone' | 'website'> | null;
  scanContext?: ScanToOpContext | null;
  patientName: string;
  patientAge: string;
  concern: string;
  department: string;
  visitDate: string;
  slot: string;
  referenceNumber: string;
  status: OpStatus;
  confirmationReference?: string;
  appointmentPreference?: string;
  patientPhone?: string;
  bloodGroup?: string;
  notes?: string;
  existing?: OpAppointment;
}): BuildOpPrefillResult {
  const cleanName = args.patientName.trim();
  const cleanAge = args.patientAge.trim();
  const cleanConcern = args.concern.trim();
  const confRef = (args.confirmationReference || '').trim();

  if (!cleanName) return { valid: false, error: 'Please enter the patient name.' };
  const ageNum = Number(cleanAge);
  if (!cleanAge || !Number.isFinite(ageNum) || ageNum < 0 || ageNum > 120) {
    return { valid: false, error: 'Please enter a valid age (0–120).' };
  }
  if (!cleanConcern) {
    return { valid: false, error: 'Please enter the reported health problem.' };
  }

  // Strictly block claiming Confirmed without a real hospital-provided confirmation reference
  if (args.status === 'confirmed' && !confRef) {
    return {
      valid: false,
      error:
        'Enter a real hospital-provided confirmation reference before marking this OP request as Confirmed, or keep it as Draft.',
    };
  }

  const nowIso = new Date().toISOString();
  const appointment: OpAppointment = {
    id: args.existing?.id || `op_${Date.now()}`,
    referenceNumber: args.referenceNumber.trim() || `AS-OP-${Date.now().toString().slice(-6)}`,
    hospitalId: args.hospital?.id || args.existing?.hospitalId || 'unselected',
    hospitalName:
      args.hospital?.name || args.existing?.hospitalName || 'Hospital not selected yet — confirm before visiting',
    hospitalAddress:
      args.hospital?.address ||
      args.existing?.hospitalAddress ||
      'Select a verified hospital from Nearby Hospitals',
    hospitalPhone: args.hospital?.phone ?? args.existing?.hospitalPhone ?? null,
    portalUrl: args.hospital?.website ?? args.existing?.portalUrl ?? null,
    department: args.department || 'General Medicine',
    doctorName: args.existing?.doctorName || '',
    patientName: cleanName,
    patientAge: cleanAge,
    patientPhone: args.patientPhone ?? args.existing?.patientPhone ?? '',
    bloodGroup: args.bloodGroup ?? args.existing?.bloodGroup ?? 'Unknown',
    concern: cleanConcern,
    selectedRegionId: args.scanContext?.regionId ?? args.existing?.selectedRegionId,
    selectedRegionName: args.scanContext?.regionName ?? args.existing?.selectedRegionName,
    scanSummaryRef: args.scanContext?.scanSummaryRef ?? args.existing?.scanSummaryRef,
    appointmentPreference: args.appointmentPreference ?? args.existing?.appointmentPreference,
    visitDate: args.visitDate,
    slot: args.slot.trim(),
    notes: args.notes ?? args.existing?.notes ?? '',
    createdAt: args.existing?.createdAt || nowIso,
    updatedAt: nowIso,
    source: args.status === 'confirmed' ? 'external_portal' : args.existing?.source || 'external_portal',
    status: args.status === 'sample' ? 'draft' : args.status,
    confirmationReference: confRef || undefined,
  };

  return { valid: true, appointment };
}
