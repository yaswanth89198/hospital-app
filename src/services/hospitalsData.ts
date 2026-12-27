import type { LatLngPoint, OpAppointment, OpStatus } from './types';

export const OP_STORAGE_KEY = 'anatoscan_op_records_v2';

export function normalizeOpStatus(raw: string | undefined): OpStatus {
  if (raw === 'pending_portal') return 'draft';
  if (raw === 'upcoming') return 'awaiting_confirmation';
  if (
    raw === 'draft' ||
    raw === 'request_submitted' ||
    raw === 'awaiting_confirmation' ||
    raw === 'confirmed' ||
    raw === 'cancelled' ||
    raw === 'completed' ||
    raw === 'sample'
  ) {
    return raw;
  }
  return 'draft';
}

export const OP_STATUS_META: Record<OpStatus, { label: string; badgeClass: string }> = {
  draft: { label: 'Draft', badgeClass: 'bg-amber-100 text-amber-900' },
  request_submitted: { label: 'Request submitted', badgeClass: 'bg-sky-100 text-sky-900' },
  awaiting_confirmation: { label: 'Awaiting confirmation', badgeClass: 'bg-indigo-100 text-indigo-900' },
  confirmed: { label: 'Confirmed', badgeClass: 'bg-emerald-100 text-emerald-900' },
  cancelled: { label: 'Cancelled', badgeClass: 'bg-slate-200 text-slate-700' },
  completed: { label: 'Completed', badgeClass: 'bg-[#DFF3F2] text-[#07585E]' },
  sample: { label: 'SAMPLE / NOT BOOKED', badgeClass: 'bg-amber-100 text-amber-900' },
};

export function suggestDepartmentForConcern(concern: string): string {
  const c = concern.toLowerCase();
  if (/kidney|renal|urine|urinary|flank|bladder|stone/.test(c)) return 'Nephrology';
  if (/chest|heart|palpitation|bp|blood pressure|cardiac/.test(c)) return 'Cardiology';
  if (/bone|joint|knee|shoulder|back|spine|fracture|sprain|ankle|elbow|wrist|hip|muscle/.test(c)) return 'Orthopedics';
  if (/headache|migraine|nerve|numb|tingl|seizure|dizzy|stroke|brain/.test(c)) return 'Neurology';
  if (/skin|rash|itch|eczema|acne|burn|allergy|wound|cut|scrape/.test(c)) return 'Dermatology';
  if (/eye|vision|cataract|red eye|blurred/.test(c)) return 'Ophthalmology';
  if (/ear|nose|throat|sinus|tonsil|hearing|voice/.test(c)) return 'ENT';
  if (/cough|breath|asthma|lung|wheez|tb|pneumonia/.test(c)) return 'Pulmonology';
  if (/stomach|abdomen|belly|acid|gastr|liver|vomit|diarrhea|digestion|ulcer/.test(c)) return 'Gastroenterology';
  if (/child|baby|infant|kid|pediatric/.test(c)) return 'Pediatrics';
  if (/period|pregnan|gynec|pelvic|uterus/.test(c)) return 'Gynecology';
  if (/tooth|teeth|gum|dental|jaw pain/.test(c)) return 'Dental';
  if (/prostate|urolog/.test(c)) return 'Urology';
  if (/cancer|tumor|oncolog|chemo/.test(c)) return 'Oncology';
  return 'General Medicine';
}

export type HospitalOwnership = 'government' | 'private' | 'unclassified';

const EXCLUDED_PLACE_TYPES = new Set([
  'veterinary_care',
  'pet_store',
  'animal_shelter',
  'zoo',
  'aquarium',
  'pharmacy',
  'drugstore',
  'medical_lab',
  'dental_clinic',
  'dentist',
  'physiotherapist',
  'spa',
  'beauty_salon',
  'gym',
  'school',
  'university',
]);

const VETERINARY_OR_IRRELEVANT_REGEX =
  /\b(vet|veterinary|veterinarian|animal hospital|animal clinic|animal care|pet hospital|pet clinic|pet care|pet shop|cattle|livestock|poultry|dog|dogs|cat|cats|canine|feline|equine|avian|dairy|pashu|pashuvydyasala|goshala|gosala|zoo|aquarium|fisheries|diagnostic lab|pathology lab|blood bank only|medical store|medicals|chemist|pharmacy|drug store|apollo pharmacy|medplus|opticals|optical)\b/i;

/**
 * Strictly excludes veterinary hospitals, animal clinics, pet services,
 * standalone pharmacies, and unrelated businesses from human hospital listings.
 */
export function isHumanHospitalPlace(opts: {
  name?: string | null;
  primaryTypeDisplayName?: string | null;
  types?: string[] | null;
}): boolean {
  const name = (opts.name || '').trim();
  const primaryType = (opts.primaryTypeDisplayName || '').trim();
  const types = Array.isArray(opts.types) ? opts.types : [];

  if (!name) return false;

  // Allow explicit hospitals even if secondary tags exist, ONLY if name is not veterinary/animal
  const hasVeterinaryType = types.some((t) => t === 'veterinary_care' || t === 'pet_store' || t === 'animal_shelter');
  if (hasVeterinaryType) return false;

  if (VETERINARY_OR_IRRELEVANT_REGEX.test(name)) {
    // Allow genuine multi-specialty hospitals that happen to contain "lab" only if they are explicitly hospitals
    if (!/\b(hospital|area hospital|district hospital|chc|phc|community health|primary health|government general)\b/i.test(name)) {
      return false;
    }
    if (/\b(vet|veterinary|veterinarian|animal|pet|cattle|livestock|poultry|pashu|goshala)\b/i.test(name)) {
      return false;
    }
  }

  if (/\b(vet|veterinary|animal|pet)\b/i.test(primaryType)) {
    return false;
  }

  // If the primary/secondary types are strictly excluded non-hospital types and name doesn't say hospital
  const isHospitalType = types.includes('hospital') || /hospital|health cent|medical centre|medical center|infirmary/i.test(name + ' ' + primaryType);
  if (!isHospitalType && types.length > 0 && types.every((t) => EXCLUDED_PLACE_TYPES.has(t))) {
    return false;
  }

  return true;
}

/**
 * Classifies ownership conservatively from verified Google Places display name only.
 * Never invents ownership when the name gives no clear signal.
 */
export function classifyHospitalOwnership(name: string): HospitalOwnership {
  const n = name.toLowerCase();
  if (
    /\b(government|govt\.?|gov\.|district hospital|general hospital|area hospital|primary health|uphc|phc|chc|community health|sub[- ]?cent|civil hospital|taluk hospital|mandal hospital|municipal hospital|corporation hospital|teaching hospital|aiims|esi |esic|railway hospital|army hospital|command hospital|navy hospital|air force hospital|military hospital|cantonment|medical college hospital|apvvp|tvvp|sarkari|prabhutva|nims|pbm|safdarjung|ggmc|ggh|osmania|gandhi hospital|king george|kgh|state hospital|public health)\b/.test(
      n
    )
  ) {
    return 'government';
  }
  if (
    /\b(apollo|fortis|max |manipal|narayana|yashoda|kims|aig|care hospital|rainbow|medicover|aster|gleneagles|columbia asia|medanta|kokilaben|lilavati|wockhardt|hcg|continental|sunshine|kamineni|star hospital|citizens|virinchi|private|pvt\.?|trust hospital|charitable|multi[- ]?special|super[- ]?special|clinic|nursing home|healthcare|polyclinic|maternity home|eye care|heart institute|hospital & research)\b/.test(
      n
    )
  ) {
    return 'private';
  }
  return 'unclassified';
}

export function getOwnershipLabel(ownership: HospitalOwnership): string {
  if (ownership === 'government') return 'Government';
  if (ownership === 'private') return 'Private';
  return 'Ownership unverified';
}

export function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h =
    s1 * s1 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      s2 *
      s2;
  return Number((2 * R * Math.asin(Math.min(1, Math.sqrt(h)))).toFixed(1));
}

export function formatDistance(km: number | null, unit: 'km' | 'mi' = 'km'): string | null {
  if (km === null || !Number.isFinite(km)) return null;
  if (unit === 'mi') {
    return `${(km * 0.621371).toFixed(1)} mi`;
  }
  return `${km.toFixed(1)} km`;
}

export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizePhoneHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^+\d]/g, '');
  return cleaned.length >= 3 ? `tel:${cleaned}` : null;
}

export function loadOpAppointments(): OpAppointment[] {
  try {
    // Purge legacy demo-only booking key so no fake hospital tickets remain
    localStorage.removeItem('anatoscan_demo_op_bookings');
    const raw = localStorage.getItem(OP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (a): a is OpAppointment =>
          Boolean(a && typeof a.id === 'string' && typeof a.hospitalName === 'string' && a.source)
      )
      .map((a) => ({
        ...a,
        status: normalizeOpStatus(a.status),
      }));
  } catch {
    return [];
  }
}

export function saveOpAppointments(list: OpAppointment[]): void {
  try {
    localStorage.setItem(OP_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function buildDirectionsUrl(dest: LatLngPoint, label?: string, placeId?: string): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${dest.lat},${dest.lng}`,
    travelmode: 'driving',
  });
  if (placeId) {
    params.set('destination_place_id', placeId);
  } else if (label) {
    params.set('query', label);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/**
 * Key-free Google Maps Search URL fallback so users can always open live
 * Google Maps hospital results even when API quota or credentials fail.
 */
export function buildGoogleMapsHospitalSearchUrl(opts: {
  query?: string;
  center?: LatLngPoint | null;
  radiusMeters?: number;
}): string {
  const cleanQuery = (opts.query || '').trim();
  const baseQuery = cleanQuery
    ? /hospital/i.test(cleanQuery)
      ? cleanQuery
      : `hospitals in ${cleanQuery}`
    : opts.center
    ? `hospitals near ${opts.center.lat.toFixed(4)},${opts.center.lng.toFixed(4)}`
    : 'hospitals near me';
  const params = new URLSearchParams({
    api: '1',
    query: baseQuery,
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

export const OP_DEPARTMENT_OPTIONS = [
  'Nephrology',
  'Cardiology',
  'General Medicine',
  'Orthopedics',
  'Neurology',
  'Pediatrics',
  'Dermatology',
  'ENT',
  'Ophthalmology',
  'Gastroenterology',
  'Pulmonology',
  'Gynecology',
  'Urology',
  'Oncology',
  'Dental',
  'Other',
] as const;

export const SAMPLE_OP_PREVIEW: OpAppointment = {
  id: 'sample_aig_hyd',
  referenceNumber: 'SAMPLE-NOT-BOOKED',
  hospitalId: 'sample_aig_hyderabad',
  hospitalName: 'AIG Hospitals Hyderabad',
  hospitalAddress: 'Gachibowli, Hyderabad, Telangana (Sample Preview Only)',
  hospitalPhone: null,
  portalUrl: null,
  department: 'Nephrology',
  doctorName: '',
  patientName: 'Yaswanth Kocherla',
  concern: 'kidney problem',
  patientPhone: '',
  patientAge: '',
  bloodGroup: 'Unknown',
  visitDate: 'Preview Date',
  slot: 'Morning Slot (Sample)',
  notes: 'Preview-only example OP card. No appointment has been booked or submitted.',
  createdAt: '2026-01-01T00:00:00.000Z',
  source: 'sample_preview',
  status: 'sample',
  isSample: true,
};

/**
 * Separate fictional sample OP cards clearly marked SAMPLE / NOT BOOKED.
 * Provided strictly to demonstrate the OP card layout, editing, PNG/PDF export, and sharing.
 */
export const DEMO_SAMPLE_OP_CARDS: OpAppointment[] = [
  {
    id: 'sample_demo_001',
    referenceNumber: 'AS-DEMO-001',
    hospitalId: 'demo_hospital_001',
    hospitalName: 'City General Hospital (Sample)',
    hospitalAddress: 'Example Medical District, Hyderabad (Fictional Sample Only)',
    hospitalPhone: null,
    portalUrl: null,
    department: 'Orthopedics',
    doctorName: 'Sample Clinician (Unassigned)',
    patientName: 'Priya Nair',
    concern: 'Right knee stiffness and swelling after walking',
    patientPhone: '',
    patientAge: '34',
    bloodGroup: 'Unknown',
    visitDate: '2026-02-14',
    slot: '10:30 AM (Sample)',
    notes:
      'SAMPLE / NOT BOOKED — Fictional demonstration card. No real appointment or hospital booking exists.',
    createdAt: '2026-01-01T09:00:00.000Z',
    source: 'sample_preview',
    status: 'sample',
    isSample: true,
  },
  {
    id: 'sample_demo_002',
    referenceNumber: 'AS-DEMO-002',
    hospitalId: 'demo_hospital_002',
    hospitalName: 'Apollo Specialty Centre (Sample)',
    hospitalAddress: 'Example Health Avenue, Bengaluru (Fictional Sample Only)',
    hospitalPhone: null,
    portalUrl: null,
    department: 'Dermatology',
    doctorName: 'Sample Clinician (Unassigned)',
    patientName: 'Rohan Kulkarni',
    concern: 'Mild itching rash on forearm for 3 days',
    patientPhone: '',
    patientAge: '28',
    bloodGroup: 'Unknown',
    visitDate: '2026-02-18',
    slot: '02:00 PM (Sample)',
    notes:
      'SAMPLE / NOT BOOKED — Fictional demonstration card. No real appointment or hospital booking exists.',
    createdAt: '2026-01-02T11:30:00.000Z',
    source: 'sample_preview',
    status: 'sample',
    isSample: true,
  },
];

/**
 * Finds any preview-only sample card by id (SAMPLE_OP_PREVIEW or AS-DEMO-001/002).
 */
export function findSampleOpCard(id: string): OpAppointment | null {
  if (id === SAMPLE_OP_PREVIEW.id) return SAMPLE_OP_PREVIEW;
  return DEMO_SAMPLE_OP_CARDS.find((c) => c.id === id) ?? null;
}

/**
 * Generates a unique personal OP reference ID (AS-OP-YYYYMMDD-XXXX).
 * Note: This is a user-side reference ID — NOT a hospital-confirmed booking token.
 */
export function generateOpReferenceId(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const buf = new Uint8Array(4);
    globalThis.crypto.getRandomValues(buf);
    for (let i = 0; i < 4; i++) {
      suffix += chars[buf[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `AS-OP-${yyyy}${mm}${dd}-${suffix}`;
}

const GENERIC_PLACE_TYPES = new Set([
  'point_of_interest',
  'establishment',
  'health',
  'premise',
  'subpremise',
  'street_address',
  'route',
]);

export function formatPlaceSpecialties(
  primaryTypeDisplayName?: string | null,
  types?: string[] | null
): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const add = (label: string) => {
    const clean = label.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    results.push(clean);
  };

  if (primaryTypeDisplayName) {
    add(primaryTypeDisplayName);
  }
  if (Array.isArray(types)) {
    for (const raw of types) {
      if (GENERIC_PLACE_TYPES.has(raw)) continue;
      const readable = raw
        .split('_')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      add(readable);
      if (results.length >= 4) break;
    }
  }
  return results;
}

