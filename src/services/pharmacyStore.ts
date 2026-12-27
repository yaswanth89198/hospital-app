import { MEDICINE_REFERENCES } from '../data/careGuideData';
import {
  CURATED_MEDICINE_PRODUCTS,
  MEDICAL_DEVICE_CATALOG,
  getCuratedProductImageUrl,
} from '../data/medicalCatalogData';
import {
  MEDICINE_CATEGORIES,
  OFFICIAL_PHARMACY_SOURCES,
  UNAVAILABLE_PRICE_COPY,
  type LikeForLikeComparisonResult,
  type MedicineCategoryId,
  type PharmacyDataImportLog,
  type PharmacyMedicineRecord,
  type PharmacyOrderDraft,
  type PharmacyUseClass,
  type VerifiedSellerOffer,
} from './pharmacyTypes';

const IMPORTED_CATALOG_KEY = 'anatoscan_pharmacy_catalog_v1';
const IMPORT_LOGS_KEY = 'anatoscan_pharmacy_import_logs_v1';
const ORDERS_KEY = 'anatoscan_pharmacy_orders_v1';
const SELLER_OFFERS_KEY = 'anatoscan_pharmacy_offers_v1';
const SAVED_PRODUCTS_KEY = 'anatoscan_pharmacy_saved_v1';
const INQUIRY_CART_KEY = 'anatoscan_pharmacy_cart_v1';

export interface PharmacySavedProduct {
  productId: string;
  brandName: string;
  genericName: string;
  productStrength: string;
  dosageForm: string;
  packQuantity: string;
  savedAt: string;
}

export interface PharmacyInquiryCartItem {
  productId: string;
  medicineName: string;
  genericName: string;
  productStrength: string;
  dosageForm: string;
  packQuantity: string;
  quantity: number;
  useClass: PharmacyUseClass;
  updatedAt: string;
}

let memoryCatalog: PharmacyMedicineRecord[] = [];
let memoryLogs: PharmacyDataImportLog[] = [];
let memoryOrders: PharmacyOrderDraft[] = [];
let memoryOffers: VerifiedSellerOffer[] = [];
let memorySaved: PharmacySavedProduct[] = [];
let memoryCart: PharmacyInquiryCartItem[] = [];

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (!hasLocalStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or restricted; fall back to in-memory copy gracefully
  }
}

function normToken(value?: string | null): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function buildMedicineDedupeKey(input: {
  brandName: string;
  genericName: string;
  productStrength: string;
  dosageForm: string;
  packQuantity?: string;
}): string {
  return [
    normToken(input.brandName),
    normToken(input.genericName),
    normToken(input.productStrength),
    normToken(input.dosageForm),
    normToken(input.packQuantity),
  ].join('|');
}

export function inferCategoryFromDosageForm(rawForm: string, medicineName = ''): MedicineCategoryId {
  const hay = `${rawForm} ${medicineName}`.toLowerCase();
  if (/\b(iv fluid|intravenous fluid|dextrose|ringer|lactated ringer|mannitol|infusion bag)\b/.test(hay)) return 'iv_fluids';
  if (/\b(saline|sodium chloride 0\.9|normal saline|\bns\b)\b/.test(hay)) return 'saline_solutions';
  if (/\b(ampoule|vial)\b/.test(hay)) return 'ampoules_vials';
  if (/\b(inj|injection|intravenous|intramuscular|subcutaneous|im|iv|sc)\b/.test(hay)) return 'injections';
  if (/\b(eye drop|ophthalmic)\b/.test(hay)) return 'eye_drops';
  if (/\b(ear drop|otic)\b/.test(hay)) return 'ear_drops';
  if (/\b(nasal|spray)\b/.test(hay)) return 'nasal_preparations';
  if (/\b(inhaler|neb|rotacap|respule|dpi|mdi)\b/.test(hay)) return 'inhalers';
  if (/\b(oral solution|ors|powder for solution|rehydration)\b/.test(hay)) return 'oral_solutions';
  if (/\b(suspension)\b/.test(hay)) return 'suspensions';
  if (/\b(syrup|elixir|linctus)\b/.test(hay)) return 'syrups';
  if (/\b(cream|ointment|gel|lotion)\b/.test(hay)) return 'creams_ointments';
  if (/\b(bandage|gauze|plaster|antiseptic|dressing|first aid|swab)\b/.test(hay)) return 'first_aid_supplies';
  if (/\b(surgical|suture|catheter|cannula|scalpel|drape)\b/.test(hay)) return 'surgical_supplies';
  if (/\b(thermometer|oximeter|glucometer|bp monitor|nebulizer|syringe|device|brace)\b/.test(hay)) return 'medical_devices';
  if (/\b(cap|capsule)\b/.test(hay)) return 'capsules';
  return 'tablets';
}

export function isHospitalUseCategory(categoryId: MedicineCategoryId): boolean {
  return MEDICINE_CATEGORIES.some((c) => c.id === categoryId && c.hospitalUseOnly);
}

/**
 * Maps legacy 17-category medicalCatalogData IDs onto Smart Pharmacy's 17 standardized category IDs.
 */
function mapCatalogCategoryId(legacyId: string, label = ''): MedicineCategoryId {
  switch (legacyId) {
    case 'iv_fluids':
      return /sodium chloride|saline/i.test(label) ? 'saline_solutions' : 'iv_fluids';
    case 'injections':
      return /ampul|vial/i.test(label) ? 'ampoules_vials' : 'injections';
    case 'vaccines':
      return 'ampoules_vials';
    case 'inhalers':
      return 'inhalers';
    case 'insulin_pens':
      return 'injections';
    case 'tablets':
      return /capsule/i.test(label) ? 'capsules' : 'tablets';
    case 'syrups':
      return /suspension/i.test(label) ? 'suspensions' : /oral solution|liquid/i.test(label) ? 'oral_solutions' : 'syrups';
    case 'drops':
      return /ear/i.test(label) ? 'ear_drops' : /nasal/i.test(label) ? 'nasal_preparations' : 'eye_drops';
    case 'topicals':
      return 'creams_ointments';
    case 'iv_sets':
    case 'iv_cannulas':
      return 'surgical_supplies';
    case 'syringes':
    case 'nebulizers':
    case 'infusion_pumps':
    case 'syringe_pumps':
    case 'oxygen_masks':
    case 'other_equipment':
      return 'medical_devices';
    default:
      return inferCategoryFromDosageForm(legacyId, label);
  }
}

/**
 * Educational generic & verified NIH DailyMed reference entries derived strictly from
 * existing careGuideData.ts (8 generic refs) + medicalCatalogData.ts (22 DailyMed products + 14 devices).
 * NEVER fabricates commercial Indian brand prices, MRPs, discounts, stock counts, or packaging photos.
 */
export function getEducationalGenericCatalog(): PharmacyMedicineRecord[] {
  const curatedMeds: PharmacyMedicineRecord[] = CURATED_MEDICINE_PRODUCTS.map((p) => {
    const categoryId = mapCatalogCategoryId(p.categoryId, `${p.displayName} ${p.genericName}`);
    const hospitalOnly =
      isHospitalUseCategory(categoryId) ||
      Boolean(p.isInjectionReference) ||
      /hospital/i.test(p.prescriptionRequired);
    const useClass: PharmacyUseClass = hospitalOnly
      ? 'hospital_use'
      : /otc/i.test(p.prescriptionRequired) && !/rx/i.test(p.prescriptionRequired)
        ? 'patient_use'
        : 'prescription_only';
    const imgUrl = getCuratedProductImageUrl(p);
    return {
      id: `ref_med_${p.id}`,
      dedupeKey: buildMedicineDedupeKey({
        brandName: p.brandName,
        genericName: p.genericName,
        productStrength: p.labeledStrength,
        dosageForm: p.categoryId,
        packQuantity: p.packageVolume || 'Verify label',
      }),
      brandName: p.brandName,
      genericName: p.genericName,
      composition: p.composition || p.genericName,
      productStrength: p.labeledStrength,
      dosageForm: p.approvedRoutes,
      categoryId,
      packQuantity: p.packageVolume || 'See official label',
      manufacturer: p.manufacturer,
      useClass,
      prescriptionRequired: useClass !== 'patient_use',
      isControlledDrug: false,
      approvedInfo: p.clinicalUses,
      safetyInfo: p.precautionsAndRisks,
      imageUrl: imgUrl,
      imageMatchStatus: imgUrl ? 'verified_generic_reference' : 'unavailable',
      mrpInr: null,
      recordOrigin: 'educational_reference',
      sourceName: p.sourceName,
      sourceUrl: p.sourceUrl,
      approvalStatus: 'unverified',
      lastUpdatedAt: p.lastVerified,
    };
  });

  const curatedDevices: PharmacyMedicineRecord[] = MEDICAL_DEVICE_CATALOG.map((d) => {
    const categoryId = mapCatalogCategoryId(d.categoryId, `${d.nameEn} ${d.deviceType}`);
    const hospitalOnly = isHospitalUseCategory(categoryId);
    const useClass: PharmacyUseClass = hospitalOnly ? 'hospital_use' : 'patient_use';
    return {
      id: `ref_dev_${d.id}`,
      dedupeKey: buildMedicineDedupeKey({
        brandName: d.nameEn,
        genericName: d.deviceType,
        productStrength: d.capacityOrSize || 'Standard',
        dosageForm: d.categoryId,
        packQuantity: d.reusability,
      }),
      brandName: d.nameEn,
      genericName: d.deviceType,
      composition: d.sterilityStatus,
      productStrength: d.capacityOrSize || 'Standard clinical specification',
      dosageForm: 'Medical Device',
      categoryId,
      packQuantity: d.reusability,
      manufacturer: 'Reference device specification (no commercial brand assigned)',
      useClass,
      prescriptionRequired: hospitalOnly,
      isControlledDrug: false,
      approvedInfo: d.intendedUses,
      safetyInfo: d.safetyPrecautions,
      imageUrl: d.imageUrl,
      imageMatchStatus: d.imageUrl ? 'verified_generic_reference' : 'unavailable',
      mrpInr: null,
      recordOrigin: 'educational_reference',
      sourceName: d.sourceName,
      sourceUrl: d.sourceUrl,
      approvalStatus: 'unverified',
      lastUpdatedAt: d.lastVerified,
    };
  });

  const genericRefs: PharmacyMedicineRecord[] = MEDICINE_REFERENCES.map((ref) => {
    const categoryId = inferCategoryFromDosageForm(ref.dosageFormMatch, ref.genericName);
    const hospitalOnly = isHospitalUseCategory(categoryId);
    const useClass: PharmacyUseClass = hospitalOnly
      ? 'hospital_use'
      : ref.prescriptionStatus === 'Rx'
        ? 'prescription_only'
        : 'patient_use';
    const strength = ref.strengthHint || 'Varies by product';
    const genericName = ref.genericName;
    return {
      id: `edu_${ref.id}`,
      dedupeKey: buildMedicineDedupeKey({
        brandName: '',
        genericName,
        productStrength: strength,
        dosageForm: ref.dosageFormMatch,
        packQuantity: 'Generic reference',
      }),
      brandName: '',
      genericName,
      composition: ref.genericMatchName,
      productStrength: strength,
      dosageForm: ref.dosageFormMatch.charAt(0).toUpperCase() + ref.dosageFormMatch.slice(1),
      categoryId,
      packQuantity: 'Reference only (no pack price)',
      manufacturer: 'Generic ingredient reference — no brand assigned',
      useClass,
      prescriptionRequired: ref.prescriptionStatus !== 'OTC',
      isControlledDrug: false,
      approvedInfo: ref.uses,
      safetyInfo: [ref.allergyWarnings, ...ref.contraindications.slice(0, 2)].filter(Boolean).join(' '),
      imageUrl: null,
      imageMatchStatus: 'unavailable',
      mrpInr: null,
      recordOrigin: 'educational_reference',
      sourceName: ref.sourceLabel,
      sourceUrl: ref.sourceUrl,
      approvalStatus: 'unverified',
      lastUpdatedAt: 'Educational reference (non-commercial)',
    };
  });

  return [...genericRefs, ...curatedMeds, ...curatedDevices];
}

export function loadSavedProducts(): PharmacySavedProduct[] {
  if (!hasLocalStorage()) return [...memorySaved];
  const stored = readJson<PharmacySavedProduct[]>(SAVED_PRODUCTS_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export function toggleSavedProduct(med: PharmacyMedicineRecord): PharmacySavedProduct[] {
  const current = loadSavedProducts();
  const exists = current.some((x) => x.productId === med.id);
  const next = exists
    ? current.filter((x) => x.productId !== med.id)
    : [
        {
          productId: med.id,
          brandName: med.brandName,
          genericName: med.genericName,
          productStrength: med.productStrength,
          dosageForm: med.dosageForm,
          packQuantity: med.packQuantity,
          savedAt: new Date().toISOString(),
        },
        ...current,
      ].slice(0, 100);
  memorySaved = next;
  writeJson(SAVED_PRODUCTS_KEY, next);
  return next;
}

export function loadInquiryCart(): PharmacyInquiryCartItem[] {
  if (!hasLocalStorage()) return [...memoryCart];
  const stored = readJson<PharmacyInquiryCartItem[]>(INQUIRY_CART_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export function addToInquiryCart(
  med: PharmacyMedicineRecord,
  quantity = 1
): PharmacyInquiryCartItem[] {
  const safeQty = Math.min(20, Math.max(1, Math.round(quantity || 1)));
  const current = loadInquiryCart();
  const next: PharmacyInquiryCartItem[] = [
    {
      productId: med.id,
      medicineName: med.brandName || med.genericName,
      genericName: med.genericName,
      productStrength: med.productStrength,
      dosageForm: med.dosageForm,
      packQuantity: med.packQuantity,
      quantity: safeQty,
      useClass: med.useClass,
      updatedAt: new Date().toISOString(),
    },
    ...current.filter((x) => x.productId !== med.id),
  ].slice(0, 50);
  memoryCart = next;
  writeJson(INQUIRY_CART_KEY, next);
  return next;
}

export function updateInquiryCartQty(productId: string, quantity: number): PharmacyInquiryCartItem[] {
  const safeQty = Math.min(20, Math.max(1, Math.round(quantity || 1)));
  const next = loadInquiryCart().map((x) =>
    x.productId === productId ? { ...x, quantity: safeQty, updatedAt: new Date().toISOString() } : x
  );
  memoryCart = next;
  writeJson(INQUIRY_CART_KEY, next);
  return next;
}

export function removeFromInquiryCart(productId: string): PharmacyInquiryCartItem[] {
  const next = loadInquiryCart().filter((x) => x.productId !== productId);
  memoryCart = next;
  writeJson(INQUIRY_CART_KEY, next);
  return next;
}

export function loadImportedCatalog(): PharmacyMedicineRecord[] {
  if (!hasLocalStorage()) return [...memoryCatalog];
  const stored = readJson<PharmacyMedicineRecord[]>(IMPORTED_CATALOG_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveImportedCatalog(records: PharmacyMedicineRecord[]): void {
  memoryCatalog = records;
  writeJson(IMPORTED_CATALOG_KEY, records);
}

export function loadImportLogs(): PharmacyDataImportLog[] {
  if (!hasLocalStorage()) return [...memoryLogs];
  const stored = readJson<PharmacyDataImportLog[]>(IMPORT_LOGS_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveImportLog(log: PharmacyDataImportLog): void {
  const next = [log, ...loadImportLogs()].slice(0, 25);
  memoryLogs = next;
  writeJson(IMPORT_LOGS_KEY, next);
}

export function loadPharmacyOrders(): PharmacyOrderDraft[] {
  if (!hasLocalStorage()) return [...memoryOrders];
  const stored = readJson<PharmacyOrderDraft[]>(ORDERS_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export function savePharmacyOrderDraft(order: PharmacyOrderDraft): { saved: boolean; error?: string } {
  if (!order.consentGranted) {
    return { saved: false, error: 'Explicit consent is required before saving an inquiry or prescription request.' };
  }
  const hasBlockedHospitalItem = order.items.some((item) => item.useClass === 'hospital_use');
  if (hasBlockedHospitalItem && order.fulfillmentMode === 'delivery') {
    return {
      saved: false,
      error: 'Hospital-use injections, ampoules/vials, and IV fluids cannot be requested for unrestricted home delivery.',
    };
  }
  const next = [order, ...loadPharmacyOrders()].slice(0, 30);
  memoryOrders = next;
  writeJson(ORDERS_KEY, next);
  return { saved: true };
}

export function loadVerifiedSellerOffers(): VerifiedSellerOffer[] {
  if (!hasLocalStorage()) return [...memoryOffers];
  const stored = readJson<VerifiedSellerOffer[]>(SELLER_OFFERS_KEY, []);
  return Array.isArray(stored) ? stored : [];
}

export function clearImportedPharmacyData(): void {
  memoryCatalog = [];
  memoryLogs = [];
  memoryOffers = [];
  if (hasLocalStorage()) {
    try {
      window.localStorage.removeItem(IMPORTED_CATALOG_KEY);
      window.localStorage.removeItem(IMPORT_LOGS_KEY);
      window.localStorage.removeItem(SELLER_OFFERS_KEY);
    } catch {
      // Ignore
    }
  }
}

export function getCombinedPharmacyCatalog(): {
  records: PharmacyMedicineRecord[];
  importedCount: number;
  educationalCount: number;
} {
  const imported = loadImportedCatalog();
  const educational = getEducationalGenericCatalog();
  return {
    records: [...imported, ...educational],
    importedCount: imported.length,
    educationalCount: educational.length,
  };
}

/**
 * Simple RFC-4180 compliant CSV / TSV line splitter (handles quoted commas cleanly).
 */
function parseDelimitedLine(line: string, delimiter: ',' | '\t'): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export interface PharmacyImportResult {
  validRecords: PharmacyMedicineRecord[];
  log: PharmacyDataImportLog;
}

function normalizeRowToRecord(
  row: Record<string, unknown>,
  rowIndex: number,
  sourceName: string,
  sourceUrl?: string
): { record?: PharmacyMedicineRecord; error?: string } {
  const get = (...keys: string[]): string => {
    for (const k of keys) {
      const exact = row[k];
      if (exact !== undefined && exact !== null && String(exact).trim() !== '') {
        return String(exact).trim();
      }
      const lowerMatch = Object.keys(row).find((rk) => rk.toLowerCase().replace(/[^a-z0-9]/g, '') === k.toLowerCase().replace(/[^a-z0-9]/g, ''));
      if (lowerMatch && row[lowerMatch] !== undefined && row[lowerMatch] !== null && String(row[lowerMatch]).trim() !== '') {
        return String(row[lowerMatch]).trim();
      }
    }
    return '';
  };

  const brandName = get('brand_name', 'brandName', 'brand', 'product_name', 'name');
  const genericName = get('generic_name', 'genericName', 'generic', 'composition', 'active_ingredient', 'salt');
  const dosageForm = get('dosage_form', 'dosageForm', 'form', 'category');
  const productStrength = get('strength', 'product_strength', 'productStrength');
  const packQuantity = get('pack_quantity', 'packQuantity', 'pack_size', 'pack', 'unit');
  const manufacturer = get('manufacturer', 'marketer', 'company');
  const barcodeGtin = get('barcode', 'barcode_gtin', 'gtin', 'ean');
  const rawMrp = get('mrp', 'mrp_inr', 'mrpInr', 'ceiling_price');
  const rawRx = get('prescription_required', 'rx_required', 'schedule', 'use_class', 'useClass');
  const approvedInfo = get('approved_info', 'indication', 'uses', 'description');
  const safetyInfo = get('safety_info', 'warnings', 'contraindications');
  const rawImageUrl = get('image_url', 'imageUrl');

  if (!brandName && !genericName) {
    return { error: `Row ${rowIndex + 1}: Missing both brand_name and generic_name.` };
  }
  if (!dosageForm) {
    return { error: `Row ${rowIndex + 1}: Missing dosage_form.` };
  }

  let mrpInr: number | null = null;
  if (rawMrp) {
    const cleaned = Number(rawMrp.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(cleaned) || cleaned < 0) {
      return { error: `Row ${rowIndex + 1}: Invalid numeric MRP value "${rawMrp}".` };
    }
    mrpInr = Number(cleaned.toFixed(2));
  }

  // Never permit unsafe data: URIs or javascript: URLs in imported image fields
  let safeImageUrl: string | null = null;
  if (rawImageUrl && /^https?:\/\//i.test(rawImageUrl)) {
    safeImageUrl = rawImageUrl.slice(0, 500);
  }

  const categoryId = inferCategoryFromDosageForm(dosageForm, `${brandName} ${genericName}`);
  const hospitalOnly = isHospitalUseCategory(categoryId);
  const rxFlagText = rawRx.toLowerCase();
  const isControlled = /\b(schedule x|narcotic|controlled|ndps)\b/.test(rxFlagText);
  const useClass: PharmacyUseClass = hospitalOnly
    ? 'hospital_use'
    : /\b(otc|patient_use|non[- ]rx|no)\b/.test(rxFlagText) && !isControlled
      ? 'patient_use'
      : 'prescription_only';

  const nowIso = new Date().toISOString();
  const dedupeKey = buildMedicineDedupeKey({
    brandName,
    genericName: genericName || brandName,
    productStrength,
    dosageForm,
    packQuantity,
  });

  return {
    record: {
      id: `imp_${Math.abs(dedupeKey.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7))}_${Date.now().toString(36).slice(-4)}`,
      dedupeKey,
      brandName,
      genericName: genericName || brandName,
      composition: get('composition', 'salt') || genericName || brandName,
      productStrength: productStrength || 'Not specified',
      dosageForm,
      categoryId,
      packQuantity: packQuantity || 'Not specified',
      manufacturer: manufacturer || 'Not stated in source dataset',
      barcodeGtin: barcodeGtin || undefined,
      useClass,
      prescriptionRequired: useClass !== 'patient_use' || isControlled,
      isControlledDrug: isControlled,
      approvedInfo: approvedInfo || 'No approved indication summary supplied in dataset.',
      safetyInfo: hospitalOnly
        ? 'Hospital/clinician use only. Do not self-administer or dispense without licensed medical oversight.'
        : safetyInfo || 'Verify full prescribing leaflet and warnings with a registered doctor or pharmacist.',
      imageUrl: safeImageUrl,
      imageMatchStatus: safeImageUrl ? 'exact_brand' : 'unavailable',
      mrpInr,
      mrpSourceName: mrpInr !== null ? sourceName : undefined,
      mrpSourceUrl: mrpInr !== null ? sourceUrl : undefined,
      recordOrigin: 'imported_dataset',
      sourceName: sourceName.trim(),
      sourceUrl: sourceUrl && /^https?:\/\//i.test(sourceUrl.trim()) ? sourceUrl.trim() : undefined,
      approvalStatus: sourceUrl && /cdsco\.gov\.in/i.test(sourceUrl) ? 'cdsco_referenced' : 'unverified',
      lastUpdatedAt: nowIso,
    },
  };
}

/**
 * Real CSV, TSV, and JSON dataset import pipeline with strict schema validation,
 * deduplication, source attribution, and timestamped error logging.
 */
export function parseAndValidatePharmacyImport(args: {
  rawContent: string;
  fileName: string;
  format: 'csv' | 'tsv' | 'json';
  sourceName: string;
  sourceUrl?: string;
  existingDedupeKeys?: Set<string>;
}): PharmacyImportResult {
  const sourceName = args.sourceName.trim() || 'User-supplied licensed dataset';
  const existingKeys = new Set(args.existingDedupeKeys || []);
  const errors: string[] = [];
  let rows: Record<string, unknown>[] = [];

  const text = args.rawContent.replace(/^\uFEFF/, '').trim();
  if (!text) {
    return {
      validRecords: [],
      log: {
        id: `imp_log_${Date.now()}`,
        fileName: args.fileName,
        format: args.format,
        sourceName,
        sourceUrl: args.sourceUrl,
        totalRows: 0,
        importedCount: 0,
        dedupedCount: 0,
        rejectedCount: 0,
        errors: ['File is empty.'],
        importedAt: new Date().toISOString(),
      },
    };
  }

  try {
    if (args.format === 'json') {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        rows = parsed.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'));
      } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { records?: unknown }).records)) {
        rows = ((parsed as { records: unknown[] }).records).filter(
          (r): r is Record<string, unknown> => Boolean(r && typeof r === 'object')
        );
      } else {
        errors.push('JSON must be an array of medicine objects or { "records": [...] }.');
      }
    } else {
      const delimiter: ',' | '\t' = args.format === 'tsv' ? '\t' : ',';
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        errors.push('CSV/TSV must include a header row and at least one data row.');
      } else {
        const headers = parseDelimitedLine(lines[0], delimiter);
        rows = lines.slice(1).map((line) => {
          const vals = parseDelimitedLine(line, delimiter);
          const obj: Record<string, unknown> = {};
          headers.forEach((h, idx) => {
            obj[h] = vals[idx] ?? '';
          });
          return obj;
        });
      }
    }
  } catch (err) {
    errors.push(`Parse error: ${err instanceof Error ? err.message : 'Invalid file syntax'}`);
  }

  const validRecords: PharmacyMedicineRecord[] = [];
  let dedupedCount = 0;
  let rejectedCount = 0;

  rows.forEach((row, idx) => {
    const res = normalizeRowToRecord(row, idx, sourceName, args.sourceUrl);
    if (res.error || !res.record) {
      rejectedCount += 1;
      if (errors.length < 25) errors.push(res.error || `Row ${idx + 1}: Invalid record.`);
      return;
    }
    if (existingKeys.has(res.record.dedupeKey)) {
      dedupedCount += 1;
      return;
    }
    existingKeys.add(res.record.dedupeKey);
    validRecords.push(res.record);
  });

  return {
    validRecords,
    log: {
      id: `imp_log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fileName: args.fileName,
      format: args.format,
      sourceName,
      sourceUrl: args.sourceUrl,
      totalRows: rows.length,
      importedCount: validRecords.length,
      dedupedCount,
      rejectedCount,
      errors,
      importedAt: new Date().toISOString(),
    },
  };
}

/**
 * Strictly compares LIKE-FOR-LIKE verified seller offers ONLY:
 * same brand name, same strength, same dosage form, same pack quantity.
 * Never fabricates discounts, claims "lowest market price", or mixes dissimilar packs.
 */
export function compareLikeForLikeOffers(
  product: Pick<
    PharmacyMedicineRecord,
    'id' | 'brandName' | 'productStrength' | 'dosageForm' | 'packQuantity' | 'mrpInr' | 'mrpSourceName'
  >,
  offers: VerifiedSellerOffer[]
): LikeForLikeComparisonResult {
  const targetBrand = normToken(product.brandName);
  const targetStrength = normToken(product.productStrength);
  const targetForm = normToken(product.dosageForm);
  const targetPack = normToken(product.packQuantity);

  let skippedNonComparableCount = 0;
  const matched = offers.filter((offer) => {
    if (!offer.verified) {
      skippedNonComparableCount += 1;
      return false;
    }
    const isExactMatch =
      normToken(offer.brandName) === targetBrand &&
      normToken(offer.productStrength) === targetStrength &&
      normToken(offer.dosageForm) === targetForm &&
      normToken(offer.packQuantity) === targetPack;
    if (!isExactMatch) {
      skippedNonComparableCount += 1;
      return false;
    }
    return true;
  });

  const officialLinks = OFFICIAL_PHARMACY_SOURCES.filter((s) => s.url).map((s) => ({
    label: s.name,
    url: s.url,
  }));

  if (matched.length === 0) {
    return {
      hasLiveSellerPrices: false,
      message: UNAVAILABLE_PRICE_COPY,
      referenceMrpInr: product.mrpInr,
      referenceMrpSource: product.mrpSourceName || null,
      comparableOffers: [],
      skippedNonComparableCount,
      officialLinks,
    };
  }

  const comparableOffers = matched
    .map((offer) => {
      const totalPayableInr = Number((offer.sellingPriceInr + offer.deliveryChargeInr).toFixed(2));
      const savingsVsMrpInr =
        product.mrpInr !== null && offer.sellingPriceInr < product.mrpInr
          ? Number((product.mrpInr - offer.sellingPriceInr).toFixed(2))
          : null;
      return {
        ...offer,
        totalPayableInr,
        savingsVsMrpInr,
      };
    })
    .sort((a, b) => a.totalPayableInr - b.totalPayableInr);

  return {
    hasLiveSellerPrices: true,
    message: `Showing ${comparableOffers.length} verified like-for-like offer(s) matching exact brand, strength, dosage form, and pack quantity.`,
    referenceMrpInr: product.mrpInr,
    referenceMrpSource: product.mrpSourceName || null,
    comparableOffers,
    skippedNonComparableCount,
    officialLinks,
  };
}

export interface OrderEligibilityResult {
  allowInquiryDraft: boolean;
  allowUnrestrictedCheckout: boolean;
  requiresPharmacistReview: boolean;
  blockReason?: string;
}

/**
 * Enforces dispensing rules:
 * - Hospital-use injections, ampoules/vials, IV fluids, saline bags, and controlled drugs
 *   NEVER permit unrestricted checkout or self-administration instructions.
 * - Prescription-only items require verified prescription consent & pharmacist review.
 * - Live payment/checkout is strictly disabled until an authorized pharmacy partner integrates.
 */
export function evaluateOrderEligibility(input: {
  useClass: PharmacyUseClass;
  isControlledDrug?: boolean;
  hasVerifiedPrescription?: boolean;
  hasActivePartnerIntegration?: boolean;
}): OrderEligibilityResult {
  if (input.isControlledDrug) {
    return {
      allowInquiryDraft: false,
      allowUnrestrictedCheckout: false,
      requiresPharmacistReview: true,
      blockReason: 'Controlled substances cannot be ordered online through AnatoScan AI. Visit a licensed pharmacy with an original signed prescription.',
    };
  }
  if (input.useClass === 'hospital_use') {
    return {
      allowInquiryDraft: true,
      allowUnrestrictedCheckout: false,
      requiresPharmacistReview: true,
      blockReason: 'Hospital-use injections, ampoules/vials, and IV fluids are blocked from unrestricted checkout and self-administration. Use hospital/pharmacist inquiry only.',
    };
  }
  if (input.useClass === 'prescription_only' && !input.hasVerifiedPrescription) {
    return {
      allowInquiryDraft: true,
      allowUnrestrictedCheckout: false,
      requiresPharmacistReview: true,
      blockReason: 'Prescription-only medicine requires uploading a valid doctor prescription and pharmacist verification before dispensing.',
    };
  }
  return {
    allowInquiryDraft: true,
    allowUnrestrictedCheckout: Boolean(input.hasActivePartnerIntegration),
    requiresPharmacistReview: input.useClass === 'prescription_only',
    blockReason: input.hasActivePartnerIntegration
      ? undefined
      : 'Live pharmacy checkout & payment processing are not connected yet. Submit as an unconfirmed availability inquiry only.',
  };
}

/**
 * Strictly preserves exact prescribed strength & dosage form.
 * Never auto-substitutes a cheaper/generic brand without explicit clinician confirmation.
 */
export function buildNoSubstitutionRxLine(args: {
  medicineName: string;
  genericName?: string;
  strength: string;
  dosageForm: string;
  useClass: PharmacyUseClass;
}) {
  return {
    prescribedOriginalName: args.medicineName.trim(),
    genericName: (args.genericName || '').trim(),
    productStrength: args.strength.trim() || 'Not specified',
    dosageForm: args.dosageForm.trim() || 'Not specified',
    useClass: args.useClass,
    substitutionRequested: false as const,
    substitutionPolicyNote:
      'Exact prescribed strength and formulation preserved. Any generic or brand switch requires explicit doctor or licensed pharmacist confirmation.',
  };
}
