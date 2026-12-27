import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_JOURNEY_STAGES,
  type HospitalBillRecord,
  type HospitalJourneyRecord,
  type JourneyRecordMeta,
  type LocalDocumentBlobMeta,
  type MedicalReportComparisonEntry,
  type PatientJourneyDatabase,
  type PatientProfileRecord,
} from './patientJourneyTypes';

export const JOURNEY_SCHEMA_VERSION = 1;
const IDB_NAME = 'anatoscan_patient_journey_db_v1';
const IDB_VERSION = 1;
const STORE_STATE = 'state';
const STORE_BLOBS = 'blobs';
const STATE_KEY = 'primary_db_v1';

export function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function makeMeta(
  ownerId: string,
  patientProfileId: string,
  overrides: Partial<JourneyRecordMeta> = {}
): JourneyRecordMeta {
  const now = new Date().toISOString();
  return {
    id: overrides.id ?? makeId('rec'),
    ownerId,
    patientProfileId,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    source: overrides.source ?? 'user_manual',
    verificationStatus: overrides.verificationStatus ?? 'unverified',
    consentStatus: overrides.consentStatus ?? 'not_requested',
    isDemo: overrides.isDemo ?? false,
    schemaVersion: JOURNEY_SCHEMA_VERSION,
  };
}

export function createEmptyDatabase(ownerId = 'local_user'): PatientJourneyDatabase {
  const defaultProfileId = 'profile_self';
  const selfProfile: PatientProfileRecord = {
    ...makeMeta(ownerId, defaultProfileId, {
      id: defaultProfileId,
      source: 'user_manual',
      verificationStatus: 'user_confirmed',
      consentStatus: 'granted',
    }),
    fullName: 'Primary Patient',
    relationLabel: 'Self',
    preferredLanguage: 'en',
  };

  return {
    schemaVersion: JOURNEY_SCHEMA_VERSION,
    activeProfileId: defaultProfileId,
    profiles: [selfProfile],
    opQueues: [],
    hospitalJourneys: [],
    discharges: [],
    bills: [],
    insuranceClaims: [],
    referrals: [],
    certificates: [],
    pendingReports: [],
    testPreps: [],
    reportTimeline: [],
    visitBriefs: [],
    voiceBridgeHistory: [],
  };
}

export function buildDefaultJourneyStages() {
  return DEFAULT_JOURNEY_STAGES.map((label, idx) => ({
    id: `stage_${idx + 1}`,
    label,
    status: idx === 0 ? ('in_progress' as const) : ('pending' as const),
    custom: false,
  }));
}

/**
 * Clearly labeled fictional demo fixture for Hospital Bill Decoder (INR 500 + 800 + 500 + 200 = 2000).
 * Only inserted when the user explicitly clicks "Load demo bill".
 */
export function createDemoHospitalBill(
  ownerId: string,
  patientProfileId: string
): HospitalBillRecord {
  return {
    ...makeMeta(ownerId, patientProfileId, {
      id: makeId('bill_demo'),
      source: 'sample_demo',
      verificationStatus: 'demo_illustrative',
      consentStatus: 'not_requested',
      isDemo: true,
    }),
    hospitalName: 'Sample City Hospital (FICTIONAL DEMO)',
    billNumber: 'DEMO-BILL-0001',
    billDate: new Date().toISOString().slice(0, 10),
    currency: 'INR',
    statedTotalMinor: 200000, // INR 2,000.00
    paidMinor: 0,
    notes: 'Illustrative demo bill only — not a real hospital invoice.',
    items: [
      {
        id: makeId('item'),
        description: 'OP Consultation Fee',
        category: 'consultation',
        quantity: 1,
        unitPriceMinor: 50000,
        discountMinor: 0,
        taxMinor: 0,
      },
      {
        id: makeId('item'),
        description: 'Complete Blood Count (CBC)',
        category: 'diagnostics',
        quantity: 1,
        unitPriceMinor: 80000,
        discountMinor: 0,
        taxMinor: 0,
      },
      {
        id: makeId('item'),
        description: 'Nursing & Observation Charge',
        category: 'nursing',
        quantity: 1,
        unitPriceMinor: 50000,
        discountMinor: 0,
        taxMinor: 0,
      },
      {
        id: makeId('item'),
        description: 'Basic Consumables Pack',
        category: 'consumables',
        quantity: 1,
        unitPriceMinor: 20000,
        discountMinor: 0,
        taxMinor: 0,
      },
    ],
  };
}

/**
 * Clearly labeled fictional Hemoglobin trend fixture for Medical Report Timeline demo.
 * Only inserted when the user explicitly clicks "Load Hemoglobin demo".
 */
export function createDemoHemoglobinEntries(
  ownerId: string,
  patientProfileId: string
): MedicalReportComparisonEntry[] {
  const base = {
    source: 'sample_demo' as const,
    verificationStatus: 'demo_illustrative' as const,
    consentStatus: 'not_requested' as const,
    isDemo: true,
  };
  return [
    {
      ...makeMeta(ownerId, patientProfileId, { id: makeId('rpt_demo'), ...base }),
      testName: 'Hemoglobin',
      valueNumeric: 11.2,
      valueText: '11.2',
      unit: 'g/dL',
      methodOrSample: 'EDTA Whole Blood',
      labName: 'Sample Diagnostic Lab (DEMO)',
      reportDate: '2026-10-10',
      refRangeLow: 12.0,
      refRangeHigh: 15.5,
      refRangeText: '12.0 - 15.5 g/dL (illustrative demo)',
      sourceFileName: 'demo_oct_10.txt',
      notes: 'Fictional demo value — not a real patient report.',
    },
    {
      ...makeMeta(ownerId, patientProfileId, { id: makeId('rpt_demo'), ...base }),
      testName: 'Hemoglobin',
      valueNumeric: 12.0,
      valueText: '12.0',
      unit: 'g/dL',
      methodOrSample: 'EDTA Whole Blood',
      labName: 'Sample Diagnostic Lab (DEMO)',
      reportDate: '2026-11-10',
      refRangeLow: 12.0,
      refRangeHigh: 15.5,
      refRangeText: '12.0 - 15.5 g/dL (illustrative demo)',
      sourceFileName: 'demo_nov_10.txt',
      notes: 'Fictional demo value — not a real patient report.',
    },
    {
      ...makeMeta(ownerId, patientProfileId, { id: makeId('rpt_demo'), ...base }),
      testName: 'Hemoglobin',
      valueNumeric: 12.8,
      valueText: '12.8',
      unit: 'g/dL',
      methodOrSample: 'EDTA Whole Blood',
      labName: 'Sample Diagnostic Lab (DEMO)',
      reportDate: '2026-12-10',
      refRangeLow: 12.0,
      refRangeHigh: 15.5,
      refRangeText: '12.0 - 15.5 g/dL (illustrative demo)',
      sourceFileName: 'demo_dec_10.txt',
      notes: 'Fictional demo value — not a real patient report.',
    },
  ];
}

// ---------- IndexedDB Adapter with In-Memory Fallback (safe for Node tests & private browsing) ----------
const memoryState = new Map<string, PatientJourneyDatabase>();
const memoryBlobs = new Map<string, { meta: LocalDocumentBlobMeta; blob: Blob }>();
const listeners = new Set<(db: PatientJourneyDatabase) => void>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openJourneyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function cloneDb(db: PatientJourneyDatabase): PatientJourneyDatabase {
  return JSON.parse(JSON.stringify(db)) as PatientJourneyDatabase;
}

function emit(db: PatientJourneyDatabase) {
  const snapshot = cloneDb(db);
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch {
      // Ignore individual subscriber errors
    }
  }
}

export async function loadJourneyDatabase(ownerId = 'local_user'): Promise<PatientJourneyDatabase> {
  if (!hasIndexedDb()) {
    const existing = memoryState.get(STATE_KEY);
    if (existing) return cloneDb(existing);
    const fresh = createEmptyDatabase(ownerId);
    memoryState.set(STATE_KEY, fresh);
    return cloneDb(fresh);
  }

  try {
    const idb = await openJourneyDb();
    const record = await new Promise<PatientJourneyDatabase | undefined>((resolve, reject) => {
      const tx = idb.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PatientJourneyDatabase | undefined);
      req.onerror = () => reject(req.error);
    });
    idb.close();

    if (record && Array.isArray(record.profiles) && record.profiles.length > 0) {
      const normalized = {
        ...createEmptyDatabase(ownerId),
        ...record,
      };
      memoryState.set(STATE_KEY, normalized);
      return cloneDb(normalized);
    }
  } catch {
    // Fall back to in-memory copy
  }

  const fresh = createEmptyDatabase(ownerId);
  memoryState.set(STATE_KEY, fresh);
  return cloneDb(fresh);
}

export async function saveJourneyDatabase(db: PatientJourneyDatabase): Promise<void> {
  const snapshot = cloneDb(db);
  memoryState.set(STATE_KEY, snapshot);

  if (hasIndexedDb()) {
    try {
      const idb = await openJourneyDb();
      await new Promise<void>((resolve, reject) => {
        const tx = idb.transaction(STORE_STATE, 'readwrite');
        tx.objectStore(STORE_STATE).put(snapshot, STATE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      idb.close();
    } catch {
      // Keep memory snapshot alive if browser denies IndexedDB write
    }
  }

  emit(snapshot);
}

export async function updateJourneyDatabase(
  updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase,
  ownerId = 'local_user'
): Promise<PatientJourneyDatabase> {
  const current = await loadJourneyDatabase(ownerId);
  const next = updater(current);
  await saveJourneyDatabase(next);
  return cloneDb(next);
}

export async function wipeJourneyDatabase(ownerId = 'local_user'): Promise<PatientJourneyDatabase> {
  const fresh = createEmptyDatabase(ownerId);
  memoryState.set(STATE_KEY, fresh);
  memoryBlobs.clear();

  if (hasIndexedDb()) {
    try {
      const idb = await openJourneyDb();
      await new Promise<void>((resolve, reject) => {
        const tx = idb.transaction([STORE_STATE, STORE_BLOBS], 'readwrite');
        tx.objectStore(STORE_STATE).put(fresh, STATE_KEY);
        tx.objectStore(STORE_BLOBS).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      idb.close();
    } catch {
      // Best-effort clear
    }
  }

  emit(fresh);
  return cloneDb(fresh);
}

/**
 * Export structured records for backup/portability (excludes raw binary blobs).
 */
export async function exportJourneyJson(ownerId = 'local_user'): Promise<string> {
  const db = await loadJourneyDatabase(ownerId);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'AnatoScan AI',
      module: 'Complete Patient Journey Assistant',
      storageNote:
        'Local IndexedDB export only. Raw uploaded PDF/image blobs are excluded for size and privacy.',
      data: db,
    },
    null,
    2
  );
}

/**
 * Store uploaded document binary inside IndexedDB blobs store (NEVER localStorage).
 */
export async function saveLocalDocumentBlob(
  file: Blob,
  meta: Omit<LocalDocumentBlobMeta, 'id' | 'createdAt' | 'sizeBytes'>
): Promise<LocalDocumentBlobMeta> {
  const fullMeta: LocalDocumentBlobMeta = {
    ...meta,
    id: makeId('blob'),
    sizeBytes: file.size,
    createdAt: new Date().toISOString(),
  };

  const payload = { meta: fullMeta, blob: file };
  memoryBlobs.set(fullMeta.id, payload);

  if (hasIndexedDb()) {
    try {
      const idb = await openJourneyDb();
      await new Promise<void>((resolve, reject) => {
        const tx = idb.transaction(STORE_BLOBS, 'readwrite');
        tx.objectStore(STORE_BLOBS).put(payload, fullMeta.id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      idb.close();
    } catch {
      // Fall back to memory map for session
    }
  }

  return fullMeta;
}

export async function getLocalDocumentBlob(
  blobId: string
): Promise<{ meta: LocalDocumentBlobMeta; blob: Blob } | null> {
  if (!blobId) return null;
  const mem = memoryBlobs.get(blobId);
  if (mem) return mem;

  if (!hasIndexedDb()) return null;
  try {
    const idb = await openJourneyDb();
    const res = await new Promise<{ meta: LocalDocumentBlobMeta; blob: Blob } | undefined>(
      (resolve, reject) => {
        const tx = idb.transaction(STORE_BLOBS, 'readonly');
        const req = tx.objectStore(STORE_BLOBS).get(blobId);
        req.onsuccess = () =>
          resolve(req.result as { meta: LocalDocumentBlobMeta; blob: Blob } | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    idb.close();
    return res ?? null;
  } catch {
    return null;
  }
}

export async function deleteLocalDocumentBlob(blobId: string): Promise<void> {
  memoryBlobs.delete(blobId);
  if (!hasIndexedDb()) return;
  try {
    const idb = await openJourneyDb();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(blobId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    idb.close();
  } catch {
    // Ignore
  }
}

/**
 * Filter any collection strictly by the active patientProfileId so records never mix across family members.
 */
export function filterByProfile<T extends { patientProfileId: string }>(
  items: T[],
  patientProfileId: string
): T[] {
  return items.filter((item) => item.patientProfileId === patientProfileId);
}

export function subscribeJourneyDatabase(
  listener: (db: PatientJourneyDatabase) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function createInitialHospitalJourney(
  ownerId: string,
  patientProfileId: string,
  input: { hospitalName: string; department: string; visitDate: string; linkedOpId?: string }
): HospitalJourneyRecord {
  const stages = buildDefaultJourneyStages();
  return {
    ...makeMeta(ownerId, patientProfileId, {
      id: makeId('journey'),
      source: 'user_manual',
      verificationStatus: 'user_confirmed',
      consentStatus: 'granted',
    }),
    linkedOpId: input.linkedOpId,
    title: `${input.department || 'OP Visit'} — ${input.hospitalName || 'Hospital'}`,
    hospitalName: input.hospitalName,
    department: input.department,
    visitDate: input.visitDate,
    compassMode: 'manual',
    currentStageId: stages[0].id,
    stages,
  };
}

/**
 * Shared React hook for reading and updating Patient Journey state from any screen or drawer.
 */
export function usePatientJourneyState(ownerId = 'local_user') {
  const [db, setDb] = useState<PatientJourneyDatabase>(() => createEmptyDatabase(ownerId));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void loadJourneyDatabase(ownerId).then((res) => {
      if (!active) return;
      setDb(res);
      setLoaded(true);
    });
    const unsubscribe = subscribeJourneyDatabase((next) => {
      if (active) setDb(next);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [ownerId]);

  const mutate = useCallback(
    async (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => {
      const next = await updateJourneyDatabase(updater, ownerId);
      setDb(next);
      return next;
    },
    [ownerId]
  );

  const wipeAll = useCallback(async () => {
    const fresh = await wipeJourneyDatabase(ownerId);
    setDb(fresh);
    return fresh;
  }, [ownerId]);

  const activeProfile =
    db.profiles.find((p) => p.id === db.activeProfileId) || db.profiles[0];

  return {
    db,
    loaded,
    activeProfile,
    activeProfileId: activeProfile?.id || db.activeProfileId,
    mutate,
    wipeAll,
    exportJson: () => exportJourneyJson(ownerId),
  };
}
