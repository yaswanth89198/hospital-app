import type {
  BillLineItem,
  MedicalReportComparisonEntry,
} from './patientJourneyTypes';

/**
 * Parse a decimal currency string (e.g. "500.50", "1,250.5", "0") safely into integer minor units (paise/cents).
 * Avoids floating-point rounding drift during hospital bill reconciliation.
 */
export function parseMoneyToMinor(raw: string): number {
  const cleaned = String(raw || '').replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
  if (!cleaned) return 0;
  const negative = cleaned.startsWith('-');
  const unsigned = cleaned.replace(/-/g, '');
  const [intPart = '0', decPart = ''] = unsigned.split('.');
  const safeInt = parseInt(intPart || '0', 10);
  if (!Number.isFinite(safeInt)) return 0;
  const paddedDec = (decPart + '00').slice(0, 2);
  const safeDec = parseInt(paddedDec, 10);
  const thirdDigit = decPart.length > 2 ? parseInt(decPart[2], 10) : 0;
  let minor = safeInt * 100 + (Number.isFinite(safeDec) ? safeDec : 0);
  if (Number.isFinite(thirdDigit) && thirdDigit >= 5) minor += 1;
  return negative ? -minor : minor;
}

export function formatMinorMoney(
  minor: number,
  currency: 'INR' | 'USD' | 'EUR' | 'GBP' = 'INR'
): string {
  const safeMinor = Number.isFinite(minor) ? Math.round(minor) : 0;
  const abs = Math.abs(safeMinor);
  const major = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  const sign = safeMinor < 0 ? '-' : '';
  const sym =
    currency === 'INR'
      ? 'INR '
      : currency === 'USD'
        ? '$'
        : currency === 'EUR'
          ? 'EUR '
          : 'GBP ';
  return `${sign}${sym}${major.toLocaleString('en-IN')}.${frac}`;
}

export interface HospitalBillCalculation {
  grossSubtotalMinor: number;
  totalDiscountMinor: number;
  totalTaxMinor: number;
  calculatedTotalMinor: number;
  statedTotalMinor: number | null;
  differenceMinor: number | null; // calculated - stated
  matchesStatedTotal: boolean | null;
  duplicateIds: string[];
  duplicateGroups: Array<{ signature: string; itemIds: string[]; description: string }>;
  categoryTotalsMinor: Record<string, number>;
  billingQuestions: string[];
}

/**
 * Deterministic integer minor-unit calculation for Hospital Bill Decoder.
 * Detects possible duplicate charges, sums by category, reconciles against stated total,
 * and produces neutral questions for the billing desk (never accuses a hospital of fraud).
 */
export function calculateHospitalBillTotals(
  items: BillLineItem[],
  statedTotalMinor?: number | null,
  currency: 'INR' | 'USD' | 'EUR' | 'GBP' = 'INR'
): HospitalBillCalculation {
  let grossSubtotalMinor = 0;
  let totalDiscountMinor = 0;
  let totalTaxMinor = 0;
  const categoryTotalsMinor: Record<string, number> = {};
  const sigMap = new Map<string, { itemIds: string[]; description: string }>();

  for (const item of items) {
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    const lineGross = Math.round(qty * item.unitPriceMinor);
    const lineDiscount = Math.max(0, Math.round(item.discountMinor || 0));
    const lineTax = Math.max(0, Math.round(item.taxMinor || 0));
    const lineNet = lineGross - lineDiscount + lineTax;

    grossSubtotalMinor += lineGross;
    totalDiscountMinor += lineDiscount;
    totalTaxMinor += lineTax;
    categoryTotalsMinor[item.category] = (categoryTotalsMinor[item.category] || 0) + lineNet;

    const normDesc = item.description.trim().toLowerCase().replace(/\s+/g, ' ');
    if (normDesc) {
      const sig = `${normDesc}|${item.unitPriceMinor}|${item.date || ''}`;
      const existing = sigMap.get(sig);
      if (existing) {
        existing.itemIds.push(item.id);
      } else {
        sigMap.set(sig, { itemIds: [item.id], description: item.description.trim() });
      }
    }
  }

  const calculatedTotalMinor = grossSubtotalMinor - totalDiscountMinor + totalTaxMinor;
  const hasStated = typeof statedTotalMinor === 'number' && Number.isFinite(statedTotalMinor);
  const differenceMinor = hasStated ? calculatedTotalMinor - statedTotalMinor! : null;
  const matchesStatedTotal = hasStated ? differenceMinor === 0 : null;

  const duplicateGroups: Array<{ signature: string; itemIds: string[]; description: string }> = [];
  const duplicateIds: string[] = [];
  for (const [signature, entry] of sigMap.entries()) {
    if (entry.itemIds.length > 1) {
      duplicateGroups.push({ signature, ...entry });
      duplicateIds.push(...entry.itemIds);
    }
  }

  const billingQuestions: string[] = [];
  if (hasStated && differenceMinor !== 0) {
    billingQuestions.push(
      `The itemized entries total ${formatMinorMoney(calculatedTotalMinor, currency)}, while the stated grand total is ${formatMinorMoney(statedTotalMinor!, currency)} (difference: ${formatMinorMoney(Math.abs(differenceMinor!), currency)}). Could the billing desk clarify the difference (e.g., round-off, advance payment, unitemized fee, or package discount)?`
    );
  }
  for (const dup of duplicateGroups) {
    billingQuestions.push(
      `"${dup.description}" appears ${dup.itemIds.length} times at the same unit rate${dup.signature.endsWith('|') ? '' : ' on the same date'}. Could you confirm whether this was performed multiple times or billed more than once?`
    );
  }
  if (totalDiscountMinor > 0) {
    billingQuestions.push(
      'Please provide a printed copy confirming how the listed discounts or scheme concessions were applied.'
    );
  }

  return {
    grossSubtotalMinor,
    totalDiscountMinor,
    totalTaxMinor,
    calculatedTotalMinor,
    statedTotalMinor: hasStated ? statedTotalMinor! : null,
    differenceMinor,
    matchesStatedTotal,
    duplicateIds,
    duplicateGroups,
    categoryTotalsMinor,
    billingQuestions,
  };
}

// ---------- Lab Report Compatibility & Comparison ----------
export interface ReportComparisonResult {
  testName: string;
  compatibleGroups: Array<{
    key: string;
    unit: string;
    methodOrSample: string;
    labName: string;
    points: MedicalReportComparisonEntry[];
    delta: number | null;
    deltaPercent: number | null;
    chartEligible: boolean;
  }>;
  hasUnitOrMethodMismatch: boolean;
  warningNote: string | null;
}

/**
 * Only chart reports together when test name, unit, and method/sample match (and belong to the same patient profile).
 * Incompatible units or methods are separated honestly into distinct groups — never plotted on one misleading axis.
 */
export function compareCompatibleLabResults(
  entries: MedicalReportComparisonEntry[],
  patientProfileId: string,
  testNameFilter?: string
): ReportComparisonResult {
  const normFilter = (testNameFilter || '').trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (e.patientProfileId !== patientProfileId) return false;
    if (normFilter && e.testName.trim().toLowerCase() !== normFilter) return false;
    return Number.isFinite(e.valueNumeric);
  });

  const groupMap = new Map<string, MedicalReportComparisonEntry[]>();
  for (const e of filtered) {
    const unitKey = e.unit.trim().toLowerCase();
    const methodKey = (e.methodOrSample || 'unspecified').trim().toLowerCase();
    const labKey = (e.labName || 'unspecified').trim().toLowerCase();
    const key = `${unitKey}|${methodKey}|${labKey}`;
    const arr = groupMap.get(key) ?? [];
    arr.push(e);
    groupMap.set(key, arr);
  }

  const compatibleGroups = Array.from(groupMap.entries()).map(([key, arr]) => {
    const sorted = [...arr].sort((a, b) => a.reportDate.localeCompare(b.reportDate));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const delta = sorted.length >= 2 ? Number((last.valueNumeric - first.valueNumeric).toFixed(4)) : null;
    const deltaPercent =
      sorted.length >= 2 && first.valueNumeric !== 0
        ? Number((((last.valueNumeric - first.valueNumeric) / Math.abs(first.valueNumeric)) * 100).toFixed(1))
        : null;
    return {
      key,
      unit: first.unit,
      methodOrSample: first.methodOrSample || 'Not stated',
      labName: first.labName || 'Not stated',
      points: sorted,
      delta,
      deltaPercent,
      chartEligible: sorted.length >= 2,
    };
  });

  const distinctUnits = new Set(filtered.map((e) => e.unit.trim().toLowerCase()));
  const distinctMethods = new Set(
    filtered.map((e) => (e.methodOrSample || 'unspecified').trim().toLowerCase())
  );
  const distinctLabs = new Set(
    filtered.map((e) => (e.labName || 'unspecified').trim().toLowerCase())
  );
  const hasUnitOrMethodMismatch = distinctUnits.size > 1 || distinctMethods.size > 1;

  let warningNote: string | null = null;
  if (hasUnitOrMethodMismatch) {
    warningNote =
      'These results use different units or testing methods. They are shown in separate groups instead of a combined chart so trends are not distorted.';
  } else if (distinctLabs.size > 1) {
    warningNote =
      'These reports came from different laboratories. Reference ranges and analyzers can vary between labs — review differences with your doctor.';
  }

  return {
    testName: testNameFilter || filtered[0]?.testName || '',
    compatibleGroups,
    hasUnitOrMethodMismatch,
    warningNote,
  };
}

// ---------- Prescription vs Pharmacy Label Comparison ----------
export type RxCompareStatus =
  | 'match'
  | 'differ'
  | 'insufficient_info'
  | 'pharmacist_review_required';

export interface RxFieldComparison {
  field: 'medicine_name' | 'active_ingredient' | 'strength' | 'dosage_form' | 'frequency';
  label: string;
  prescribedValue: string;
  dispensedValue: string;
  status: RxCompareStatus;
  note: string;
}

function normRx(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9./]+/g, ' ')
    .trim();
}

/**
 * Compare user/OCR-verified prescription fields against pharmacy label fields.
 * Never approves substitutions — differences or unclear text trigger pharmacist_review_required.
 */
export function comparePrescriptionFields(
  prescribed: {
    medicineName: string;
    activeIngredient?: string;
    strength?: string;
    dosageForm?: string;
    frequency?: string;
  },
  dispensed: {
    medicineName: string;
    activeIngredient?: string;
    strength?: string;
    dosageForm?: string;
    frequency?: string;
  }
): {
  overall: RxCompareStatus;
  fields: RxFieldComparison[];
  summary: string;
} {
  const specs: Array<{
    field: RxFieldComparison['field'];
    label: string;
    rx: string;
    disp: string;
    critical: boolean;
  }> = [
    {
      field: 'medicine_name',
      label: 'Brand / Medicine Name',
      rx: prescribed.medicineName || '',
      disp: dispensed.medicineName || '',
      critical: false,
    },
    {
      field: 'active_ingredient',
      label: 'Active Ingredient (Generic)',
      rx: prescribed.activeIngredient || '',
      disp: dispensed.activeIngredient || '',
      critical: true,
    },
    {
      field: 'strength',
      label: 'Strength',
      rx: prescribed.strength || '',
      disp: dispensed.strength || '',
      critical: true,
    },
    {
      field: 'dosage_form',
      label: 'Dosage Form',
      rx: prescribed.dosageForm || '',
      disp: dispensed.dosageForm || '',
      critical: true,
    },
    {
      field: 'frequency',
      label: 'Schedule / Frequency',
      rx: prescribed.frequency || '',
      disp: dispensed.frequency || '',
      critical: true,
    },
  ];

  const fields: RxFieldComparison[] = specs.map((s) => {
    const a = normRx(s.rx);
    const b = normRx(s.disp);
    if (!a || !b) {
      return {
        field: s.field,
        label: s.label,
        prescribedValue: s.rx || 'Not recorded',
        dispensedValue: s.disp || 'Not recorded',
        status: 'insufficient_info',
        note: 'One or both values are missing. Confirm directly with the dispensing pharmacist.',
      };
    }
    if (a === b) {
      return {
        field: s.field,
        label: s.label,
        prescribedValue: s.rx,
        dispensedValue: s.disp,
        status: 'match',
        note: 'Text matches what was entered/extracted.',
      };
    }
    return {
      field: s.field,
      label: s.label,
      prescribedValue: s.rx,
      dispensedValue: s.disp,
      status: s.critical ? 'pharmacist_review_required' : 'differ',
      note: s.critical
        ? 'Difference detected in a critical field. Do not assume this is an equivalent substitute — ask your pharmacist or prescribing doctor.'
        : 'Brand names differ. Confirm the active ingredient, strength, and form with your pharmacist.',
    };
  });

  const hasCritical = fields.some((f) => f.status === 'pharmacist_review_required');
  const hasDiffer = fields.some((f) => f.status === 'differ');
  const hasMissing = fields.some((f) => f.status === 'insufficient_info');

  if (hasCritical) {
    return {
      overall: 'pharmacist_review_required',
      fields,
      summary:
        'A critical field differs between the prescription and dispensed label. Please verify with your pharmacist or doctor before taking this medicine.',
    };
  }
  if (hasDiffer) {
    return {
      overall: 'differ',
      fields,
      summary:
        'Some text differs (for example, brand name). Ask your pharmacist to confirm the product matches your prescription.',
    };
  }
  if (hasMissing) {
    return {
      overall: 'insufficient_info',
      fields,
      summary:
        'Not all fields are available for comparison. Check the physical strip/label with your pharmacist.',
    };
  }
  return {
    overall: 'match',
    fields,
    summary:
      'Recorded fields match. This tool only compares text — always follow your doctor or pharmacist instructions.',
  };
}

// ---------- Identifier Masking ----------
export function maskIdentifier(raw: string, visibleEnd = 4): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (clean.length <= visibleEnd) return '*'.repeat(clean.length);
  const tail = clean.slice(-visibleEnd);
  return `${'*'.repeat(Math.min(8, Math.max(4, clean.length - visibleEnd)))}${tail}`;
}

// ---------- Leave Application / Travel Concession Draft ----------
export function buildLeaveApplicationDraft(input: {
  patientName: string;
  recipientTitle: string;
  fromDate: string;
  toDate: string;
  reasonShort: string;
  kind: 'leave_application_draft' | 'travel_concession_draft';
}): string {
  const name = input.patientName.trim() || '[Your Name]';
  const recipient = input.recipientTitle.trim() || '[Manager / Principal / Authority]';
  const from = input.fromDate.trim() || '[Start Date]';
  const to = input.toDate.trim() || '[End Date]';
  const reason = input.reasonShort.trim() || '[medical consultation / recovery as advised by doctor]';

  if (input.kind === 'travel_concession_draft') {
    return [
      'USER-GENERATED DRAFT — NOT AN OFFICIAL CONCESSION OR MEDICAL CERTIFICATE',
      '',
      `To: ${recipient}`,
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      '',
      'Subject: Request for guidance on medical travel concession documentation',
      '',
      `I, ${name}, plan to travel for ${reason} between ${from} and ${to}.`,
      'Please advise on the official form and authorised hospital stamp/signature required for eligibility.',
      '',
      `Applicant: ${name}`,
      'Note: Attach only an official certificate signed by an authorised treating clinician/hospital.',
    ].join('\n');
  }

  return [
    'USER-GENERATED DRAFT — NOT AN OFFICIAL MEDICAL CERTIFICATE',
    '',
    `To: ${recipient}`,
    `Date: ${new Date().toISOString().slice(0, 10)}`,
    '',
    `Subject: Leave request for medical visit (${from} to ${to})`,
    '',
    `Dear ${recipient},`,
    '',
    `I am writing to request leave from ${from} to ${to} due to ${reason}.`,
    'If an official medical or fitness certificate is required, I will submit a document issued and signed directly by the treating doctor or hospital.',
    '',
    'Sincerely,',
    name,
  ].join('\n');
}

export function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
