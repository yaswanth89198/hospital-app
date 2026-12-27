import assert from 'node:assert/strict';
import {
  buildOpRecordFromContext,
  buildScanSummaryRef,
  clearSavedPrescriptions,
  deleteSavedPrescription,
  formatStrengthVsDose,
  loadSavedPrescriptions,
  matchRegionIdFromText,
  normalizeDosageForm,
  resolvePrescriptionImageStatus,
  saveVerifiedPrescription,
} from '../src/services/verifiedPrescriptionStore';
import type { ScanToOpContext } from '../src/services/types';

function runTests() {
  clearSavedPrescriptions();

  // 1. Consent guard refuses saving prescription metadata without explicit consent
  const blocked = saveVerifiedPrescription({
    fileName: 'rx_test.jpg',
    documentType: 'printed',
    imageQuality: 'good',
    rawText: 'Tab Dolo 650 mg 1-0-1',
    consentGranted: false,
    items: [],
  });
  assert.equal(blocked.saved, false, 'Must refuse saving without consent');
  assert.equal(loadSavedPrescriptions().length, 0);

  // 2. Saving with explicit consent strips any base64 blobs and marks injectables clinician-only
  const saved = saveVerifiedPrescription({
    fileName: 'rx_valid.pdf',
    documentType: 'mixed',
    imageQuality: 'good',
    rawText: 'data:image/png;base64,AAAA1234',
    consentGranted: true,
    items: [
      {
        medicineName: 'Dolo 650',
        brandName: 'Dolo 650',
        genericName: 'Paracetamol',
        strength: '650 mg',
        dosageForm: 'Tablet',
        dosage: '1 tablet',
        frequency: 'Twice daily after food',
        duration: '3 days',
        originalInstructions: '1 tab BD after food',
        needsPharmacistVerification: false,
      },
      {
        medicineName: 'Ceftriaxone Inj',
        brandName: '',
        genericName: 'Ceftriaxone',
        strength: '1 g',
        dosageForm: 'Injection vial',
        dosage: '1 vial',
        frequency: 'Once daily',
        duration: '2 days',
        originalInstructions: 'IV slow infusion',
        needsPharmacistVerification: false,
      },
    ],
  });
  assert.equal(saved.saved, true);
  assert.ok(saved.record);
  assert.equal(saved.record.rawText, '', 'Base64 data URLs must never be stored locally');
  assert.equal(saved.record.items[1].isInjectable, true, 'Injectables must be flagged clinician-only');
  assert.equal(
    saved.record.items[1].needsPharmacistVerification,
    true,
    'Injectables must require clinician/pharmacist verification'
  );
  assert.equal(loadSavedPrescriptions().length, 1);

  // 3. Strength vs Prescribed Dose distinction
  const sd = formatStrengthVsDose({ strength: '650 mg', dosage: '1 tablet' });
  assert.equal(sd.productStrength, '650 mg');
  assert.equal(sd.prescribedDose, '1 tablet');
  assert.equal(sd.hasBothDistinct, true);

  const missingDose = formatStrengthVsDose({ strength: '500 mg', dosage: '' });
  assert.match(missingDose.prescribedDose, /confirm with doctor\/pharmacist/i);

  // 4. Dosage form normalization & honest image status
  assert.equal(normalizeDosageForm('Syrup suspension'), 'Syrups');
  assert.equal(normalizeDosageForm('Ointment tube'), 'Ointments');
  assert.equal(normalizeDosageForm('Injection ampoule'), 'Injections');
  assert.equal(normalizeDosageForm('Capsule'), 'Capsules');

  const noImg = resolvePrescriptionImageStatus({ status: 'unavailable', imageUrl: null });
  assert.equal(noImg.hasVerifiedImage, false);
  assert.match(noImg.label, /unavailable/i);

  // 5. Region mapping & scan reference ID generation
  assert.equal(matchRegionIdFromText('Left knee', 'front'), 'knee_left');
  assert.equal(matchRegionIdFromText('Right hand', 'index finger'), 'hand_right');
  const ref = buildScanSummaryRef('knee_left');
  assert.match(ref, /^SCAN-KNEELE-\d{8}-[A-Z0-9]{4}$/);

  // 6. Direct Hospital → My OP draft prefill & strict refusal of fake confirmed status
  const ctx: ScanToOpContext = {
    regionId: 'knee_left',
    regionName: 'Left Knee',
    reportedSymptoms: 'Swelling after walking',
    scanSummaryRef: ref,
    suggestedDepartment: 'Orthopaedics',
    consentToSave: true,
    createdAt: new Date().toISOString(),
  };

  const hospital = {
    id: 'place_12345',
    name: 'Apollo Health City',
    address: 'Jubilee Hills, Hyderabad',
    phone: '+91 40 2360 7777',
    website: 'https://www.apollohospitals.com/',
  };

  const fakeConfirmed = buildOpRecordFromContext({
    hospital,
    scanContext: ctx,
    patientName: 'Ramesh Rao',
    patientAge: '42',
    concern: ctx.reportedSymptoms,
    department: 'Orthopaedics',
    visitDate: '2026-12-26',
    slot: 'Morning (09:00 AM – 12:00 PM)',
    referenceNumber: 'AS-OP-123456',
    status: 'confirmed',
    confirmationReference: '',
  });
  assert.equal(fakeConfirmed.valid, false, 'Must refuse Confirmed status without real hospital reference');

  const validDraft = buildOpRecordFromContext({
    hospital,
    scanContext: ctx,
    patientName: 'Ramesh Rao',
    patientAge: '42',
    concern: ctx.reportedSymptoms,
    department: 'Orthopaedics',
    visitDate: '2026-12-26',
    slot: 'Morning (09:00 AM – 12:00 PM)',
    referenceNumber: 'AS-OP-123456',
    status: 'draft',
    appointmentPreference: 'Wheelchair access preferred',
  });
  assert.equal(validDraft.valid, true);
  assert.ok(validDraft.appointment);
  assert.equal(validDraft.appointment.hospitalId, 'place_12345');
  assert.equal(validDraft.appointment.hospitalName, 'Apollo Health City');
  assert.equal(validDraft.appointment.hospitalAddress, 'Jubilee Hills, Hyderabad');
  assert.equal(validDraft.appointment.selectedRegionName, 'Left Knee');
  assert.equal(validDraft.appointment.scanSummaryRef, ref);
  assert.equal(validDraft.appointment.status, 'draft');

  // 7. Delete saved prescription works
  deleteSavedPrescription(saved.record.id);
  assert.equal(loadSavedPrescriptions().length, 0);

  console.log('scanWorkflow.test.ts: 7/7 assertions passed');
}

runTests();
