import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BODY_SYSTEM_MEDICINE_LIBRARY,
  MEDICINE_CATEGORIES,
  OFFICIAL_PHARMACY_SOURCES,
  UNAVAILABLE_PRICE_COPY,
} from '../src/services/pharmacyTypes';
import {
  buildNoSubstitutionRxLine,
  compareLikeForLikeOffers,
  evaluateOrderEligibility,
  inferCategoryFromDosageForm,
  isHospitalUseCategory,
  parseAndValidatePharmacyImport,
  savePharmacyOrderDraft,
} from '../src/services/pharmacyStore';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('1. Exact 17 medicine categories and 12 body-system library groups exist', () => {
  assert.equal(MEDICINE_CATEGORIES.length, 17);
  assert.equal(BODY_SYSTEM_MEDICINE_LIBRARY.length, 12);
  assert.equal(isHospitalUseCategory('injections'), true);
  assert.equal(isHospitalUseCategory('iv_fluids'), true);
  assert.equal(isHospitalUseCategory('ampoules_vials'), true);
  assert.equal(isHospitalUseCategory('saline_solutions'), true);
  assert.equal(isHospitalUseCategory('tablets'), false);
  assert.ok(OFFICIAL_PHARMACY_SOURCES.some((s) => s.url.includes('nppa.gov.in')));
  assert.ok(OFFICIAL_PHARMACY_SOURCES.some((s) => s.url.includes('janaushadhi.gov.in')));
  assert.ok(OFFICIAL_PHARMACY_SOURCES.some((s) => s.url.includes('cdsco.gov.in')));
});

test('2. CSV import validates schema, deduplicates duplicates, rejects invalid rows, and flags hospital-use', () => {
  const csv = [
    'brand_name,generic_name,strength,dosage_form,pack_quantity,manufacturer,mrp',
    'TestBrandA,Paracetamol,500 mg,Tablet,10 tablets,Example Pharma,20.00',
    'TestBrandA,Paracetamol,500 mg,Tablet,10 tablets,Example Pharma,20.00',
    'TestInj,Ceftriaxone,1 g,Injection vial,1 vial,Example Pharma,65.50',
    ',,500 mg,,10 tablets,Bad Co,notanumber',
  ].join('\n');

  const res = parseAndValidatePharmacyImport({
    rawContent: csv,
    fileName: 'sample.csv',
    format: 'csv',
    sourceName: 'Unit Test Dataset',
  });

  assert.equal(res.log.totalRows, 4);
  assert.equal(res.log.importedCount, 2);
  assert.equal(res.log.dedupedCount, 1);
  assert.equal(res.log.rejectedCount, 1);
  const inj = res.validRecords.find((r) => r.brandName === 'TestInj');
  assert.ok(inj);
  assert.equal(inj.useClass, 'hospital_use');
  assert.equal(inj.prescriptionRequired, true);
});

test('3. JSON import parses wrapper { records: [...] } and blocks javascript:/data: image URLs', () => {
  const json = JSON.stringify({
    records: [
      {
        brand_name: 'SafeOint',
        generic_name: 'Povidone-Iodine',
        strength: '5%',
        dosage_form: 'Ointment',
        pack_quantity: '20 g tube',
        mrp: 45,
        image_url: 'javascript:alert(1)',
      },
    ],
  });
  const res = parseAndValidatePharmacyImport({
    rawContent: json,
    fileName: 'sample.json',
    format: 'json',
    sourceName: 'Unit Test JSON',
  });
  assert.equal(res.validRecords.length, 1);
  assert.equal(res.validRecords[0].imageUrl, null);
  assert.equal(res.validRecords[0].categoryId, 'creams_ointments');
});

test('4. Like-for-like price comparison returns exact unavailable copy when no verified offers exist', () => {
  const res = compareLikeForLikeOffers(
    {
      id: 'm1',
      brandName: 'ExactBrand',
      productStrength: '500 mg',
      dosageForm: 'Tablet',
      packQuantity: '10 tablets',
      mrpInr: 100,
      mrpSourceName: 'Test MRP Source',
    },
    []
  );
  assert.equal(res.hasLiveSellerPrices, false);
  assert.equal(res.message, UNAVAILABLE_PRICE_COPY);
  assert.equal(res.message, 'Current selling price unavailable.');
  assert.ok(res.officialLinks.length >= 2);
});

test('5. Like-for-like price comparison strictly excludes non-comparable packs/strengths', () => {
  const res = compareLikeForLikeOffers(
    {
      id: 'm1',
      brandName: 'ExactBrand',
      productStrength: '500 mg',
      dosageForm: 'Tablet',
      packQuantity: '10 tablets',
      mrpInr: 100,
      mrpSourceName: 'Test MRP',
    },
    [
      {
        id: 'o_wrong_pack',
        medicineId: 'm1',
        brandName: 'ExactBrand',
        productStrength: '500 mg',
        dosageForm: 'Tablet',
        packQuantity: '15 tablets',
        sellerName: 'Mismatch Pharmacy',
        sellingPriceInr: 70,
        deliveryChargeInr: 0,
        stockStatus: 'in_stock',
        sourceName: 'Feed',
        lastUpdatedAt: new Date().toISOString(),
        verified: true,
      },
      {
        id: 'o_exact',
        medicineId: 'm1',
        brandName: 'ExactBrand',
        productStrength: '500 mg',
        dosageForm: 'Tablet',
        packQuantity: '10 tablets',
        sellerName: 'Verified Partner Pharmacy',
        sellingPriceInr: 82,
        deliveryChargeInr: 10,
        stockStatus: 'in_stock',
        sourceName: 'Verified Partner Feed',
        lastUpdatedAt: new Date().toISOString(),
        verified: true,
      },
    ]
  );
  assert.equal(res.hasLiveSellerPrices, true);
  assert.equal(res.comparableOffers.length, 1);
  assert.equal(res.skippedNonComparableCount, 1);
  assert.equal(res.comparableOffers[0].totalPayableInr, 92);
  assert.equal(res.comparableOffers[0].savingsVsMrpInr, 18);
});

test('6. Order eligibility strictly blocks unrestricted checkout for hospital-use and controlled drugs', () => {
  const hosp = evaluateOrderEligibility({ useClass: 'hospital_use', hasVerifiedPrescription: true, hasActivePartnerIntegration: true });
  assert.equal(hosp.allowUnrestrictedCheckout, false);
  assert.equal(hosp.requiresPharmacistReview, true);

  const ctrl = evaluateOrderEligibility({ useClass: 'prescription_only', isControlledDrug: true, hasVerifiedPrescription: true });
  assert.equal(ctrl.allowInquiryDraft, false);
  assert.equal(ctrl.allowUnrestrictedCheckout, false);

  const rxMissing = evaluateOrderEligibility({ useClass: 'prescription_only', hasVerifiedPrescription: false });
  assert.equal(rxMissing.allowUnrestrictedCheckout, false);
  assert.equal(rxMissing.requiresPharmacistReview, true);
});

test('7. Hospital-use home delivery inquiry is blocked and no-auto-substitution is preserved', () => {
  const rxLine = buildNoSubstitutionRxLine({
    medicineName: 'Amoxyclav 625',
    genericName: 'Amoxicillin + Clavulanic Acid',
    strength: '625 mg',
    dosageForm: 'Tablet',
    useClass: 'prescription_only',
  });
  assert.equal(rxLine.substitutionRequested, false);
  assert.equal(rxLine.prescribedOriginalName, 'Amoxyclav 625');
  assert.equal(rxLine.productStrength, '625 mg');

  const blocked = savePharmacyOrderDraft({
    id: 'inq_blocked',
    createdAt: new Date().toISOString(),
    partnerName: 'Test',
    fulfillmentMode: 'delivery',
    items: [
      {
        medicineName: 'Normal Saline IV',
        productStrength: '500 mL',
        dosageForm: 'IV fluid',
        quantity: 1,
        useClass: 'hospital_use',
        substitutionRequested: false,
      },
    ],
    status: 'inquiry_draft',
    paymentStatus: 'not_applicable_inquiry',
    consentGranted: true,
    patientNote: '',
  });
  assert.equal(blocked.saved, false);
  assert.equal(inferCategoryFromDosageForm('IV fluid bag', 'Sodium Chloride'), 'iv_fluids');
});

test('8. BottomNav preserves Pharmacy, removes Care Guide & Anatomy tabs, and has exactly 7 tabs', () => {
  const navSrc = fs.readFileSync(path.resolve('src/components/BottomNav.tsx'), 'utf8');
  assert.equal(navSrc.includes("id: 'care_guide'"), false);
  assert.equal(navSrc.includes("id: 'anatomy'"), false);
  assert.equal(navSrc.includes("id: 'pharmacy'"), true);
  assert.equal(navSrc.includes('grid-cols-7'), true);
  const idMatches = navSrc.match(/\{\s*id:\s*'[a-z_]+'/g) || [];
  assert.equal(idMatches.length, 7);
  assert.ok(idMatches[2].includes("'pharmacy'"));

  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes("nestedRoute?.screen === 'care_guide'"));
  assert.ok(appSrc.includes("tab === 'pharmacy'"));
});

console.log(`\nALL ${passed} SMART PHARMACY TESTS PASSED`);
