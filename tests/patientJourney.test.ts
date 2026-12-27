import assert from 'node:assert/strict';
import {
  buildLeaveApplicationDraft,
  calculateHospitalBillTotals,
  compareCompatibleLabResults,
  comparePrescriptionFields,
  formatMinorMoney,
  maskIdentifier,
  parseMoneyToMinor,
} from '../src/services/journeyCalculations';
import {
  createDemoHemoglobinEntries,
  createDemoHospitalBill,
  createInitialHospitalJourney,
  exportJourneyJson,
  filterByProfile,
  loadJourneyDatabase,
  makeId,
  makeMeta,
  updateJourneyDatabase,
  wipeJourneyDatabase,
} from '../src/services/patientJourneyStore';

async function runTests() {
  let passed = 0;
  const test = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  await test('Hospital Bill Decoder exact INR 500 + 800 + 500 + 200 = INR 2,000.00', () => {
    const demo = createDemoHospitalBill('test_user', 'profile_self');
    assert.equal(demo.isDemo, true);
    const calc = calculateHospitalBillTotals(demo.items, demo.statedTotalMinor, 'INR');
    assert.equal(calc.grossSubtotalMinor, 200000);
    assert.equal(calc.calculatedTotalMinor, 200000);
    assert.equal(calc.matchesStatedTotal, true);
    assert.equal(calc.differenceMinor, 0);
    assert.equal(formatMinorMoney(calc.calculatedTotalMinor, 'INR'), 'INR 2,000.00');
  });

  await test('Hospital Bill Decoder decimal paise parsing avoids floating drift', () => {
    assert.equal(parseMoneyToMinor('19.99'), 1999);
    assert.equal(parseMoneyToMinor('0.10') + parseMoneyToMinor('0.20'), 30);
    assert.equal(parseMoneyToMinor('1,250.5'), 125050);
  });

  await test('Hospital Bill Decoder handles discounts, taxes, duplicates & mismatch question', () => {
    const calc = calculateHospitalBillTotals(
      [
        {
          id: 'a',
          description: 'CBC Test',
          category: 'diagnostics',
          quantity: 1,
          unitPriceMinor: 50000,
          discountMinor: 5000,
          taxMinor: 2500,
          date: '2026-12-01',
        },
        {
          id: 'b',
          description: 'CBC Test',
          category: 'diagnostics',
          quantity: 1,
          unitPriceMinor: 50000,
          discountMinor: 0,
          taxMinor: 0,
          date: '2026-12-01',
        },
      ],
      90000,
      'INR'
    );
    assert.equal(calc.calculatedTotalMinor, 97500);
    assert.equal(calc.matchesStatedTotal, false);
    assert.equal(calc.differenceMinor, 7500);
    assert.equal(calc.duplicateGroups.length, 1);
    assert.ok(calc.billingQuestions.some((q) => q.includes('difference')));
    assert.ok(calc.billingQuestions.some((q) => q.includes('appears 2 times')));
  });

  await test('Medical Report Timeline groups compatible Hemoglobin demo & rejects unit mismatch', () => {
    const demo = createDemoHemoglobinEntries('test_user', 'profile_self');
    const mixed = [
      ...demo,
      {
        ...makeMeta('test_user', 'profile_self', { id: 'hb_alt' }),
        testName: 'Hemoglobin',
        valueNumeric: 120,
        valueText: '120',
        unit: 'g/L',
        methodOrSample: 'EDTA Whole Blood',
        labName: 'Sample Diagnostic Lab (DEMO)',
        reportDate: '2026-12-15',
      },
      {
        ...makeMeta('test_user', 'profile_other', { id: 'hb_other' }),
        testName: 'Hemoglobin',
        valueNumeric: 15.0,
        valueText: '15.0',
        unit: 'g/dL',
        methodOrSample: 'EDTA Whole Blood',
        labName: 'Sample Diagnostic Lab (DEMO)',
        reportDate: '2026-12-20',
      },
    ];
    const cmp = compareCompatibleLabResults(mixed, 'profile_self', 'Hemoglobin');
    assert.equal(cmp.hasUnitOrMethodMismatch, true);
    assert.equal(cmp.compatibleGroups.length, 2);
    const gdlGroup = cmp.compatibleGroups.find((g) => g.unit === 'g/dL');
    assert.ok(gdlGroup);
    assert.equal(gdlGroup.points.length, 3); // Profile_other isolated!
    assert.equal(gdlGroup.delta, 1.6);
    assert.equal(gdlGroup.chartEligible, true);
  });

  await test('Prescription comparison catches match, brand differ, missing info & critical mismatch', () => {
    const matchRes = comparePrescriptionFields(
      { medicineName: 'Dolo 650', activeIngredient: 'Paracetamol', strength: '650 mg', dosageForm: 'Tablet', frequency: '1-0-1' },
      { medicineName: 'Dolo 650', activeIngredient: 'Paracetamol', strength: '650 mg', dosageForm: 'Tablet', frequency: '1-0-1' }
    );
    assert.equal(matchRes.overall, 'match');

    const brandDiffer = comparePrescriptionFields(
      { medicineName: 'Brand A', activeIngredient: 'Paracetamol', strength: '500 mg', dosageForm: 'Tablet', frequency: 'OD' },
      { medicineName: 'Brand B', activeIngredient: 'Paracetamol', strength: '500 mg', dosageForm: 'Tablet', frequency: 'OD' }
    );
    assert.equal(brandDiffer.overall, 'differ');

    const critical = comparePrescriptionFields(
      { medicineName: 'Tab X', activeIngredient: 'Paracetamol', strength: '500 mg', dosageForm: 'Tablet', frequency: 'OD' },
      { medicineName: 'Tab X', activeIngredient: 'Paracetamol', strength: '650 mg', dosageForm: 'Tablet', frequency: 'OD' }
    );
    assert.equal(critical.overall, 'pharmacist_review_required');

    const missing = comparePrescriptionFields(
      { medicineName: 'Tab Y', strength: '' },
      { medicineName: 'Tab Y', strength: '500 mg' }
    );
    assert.equal(missing.overall, 'insufficient_info');
  });

  await test('Masking policy identifiers keeps only last 4 chars', () => {
    assert.equal(maskIdentifier('AB1234567890'), '********7890');
    assert.equal(maskIdentifier('1234'), '****');
    assert.equal(maskIdentifier(''), '');
  });

  await test('Leave draft explicitly states it is NOT an official medical certificate', () => {
    const text = buildLeaveApplicationDraft({
      patientName: 'A. Rao',
      recipientTitle: 'Manager',
      fromDate: '2026-12-26',
      toDate: '2026-12-28',
      reasonShort: 'follow-up consultation',
      kind: 'leave_application_draft',
    });
    assert.ok(text.includes('NOT AN OFFICIAL MEDICAL CERTIFICATE'));
    assert.ok(text.includes('A. Rao'));
  });

  await test('Local Patient Journey store supports CRUD, 12-stage journey, profile isolation, export & wipe', async () => {
    await wipeJourneyDatabase('test_user');
    const j = createInitialHospitalJourney('test_user', 'profile_self', {
      hospitalName: 'Test Area Hospital',
      department: 'General Medicine',
      visitDate: '2026-12-25',
    });
    assert.equal(j.stages.length, 12);

    const otherProfileId = makeId('profile');
    await updateJourneyDatabase(
      (prev) => ({
        ...prev,
        hospitalJourneys: [j],
        profiles: [
          ...prev.profiles,
          {
            ...makeMeta('test_user', otherProfileId, { id: otherProfileId }),
            fullName: 'Parent',
            relationLabel: 'Mother',
            preferredLanguage: 'te',
          },
        ],
        bills: [
          createDemoHospitalBill('test_user', 'profile_self'),
          createDemoHospitalBill('test_user', otherProfileId),
        ],
      }),
      'test_user'
    );

    const loaded = await loadJourneyDatabase('test_user');
    assert.equal(filterByProfile(loaded.bills, 'profile_self').length, 1);
    assert.equal(filterByProfile(loaded.bills, otherProfileId).length, 1);

    const exported = await exportJourneyJson('test_user');
    assert.ok(exported.includes('Complete Patient Journey Assistant'));

    const wiped = await wipeJourneyDatabase('test_user');
    assert.equal(wiped.hospitalJourneys.length, 0);
    assert.equal(wiped.bills.length, 0);
  });

  console.log(`\nALL ${passed} PATIENT JOURNEY TESTS PASSED`);
}

void runTests();
