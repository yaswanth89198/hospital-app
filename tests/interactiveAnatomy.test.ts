import assert from 'node:assert/strict';
import {
  AGE_DEVELOPMENT_NOTES,
  getLocalizedStructureName,
  getOverviewAssetCoverageSummary,
  INTERACTIVE_ANATOMY_ITEMS,
  VERIFIED_ADULT_COUNTS,
} from '../src/anatomy/interactiveCatalog';
import { STRINGS, type AppLocale } from '../src/locales/strings';
import { resolveAnatomyAsset } from '../src/anatomy/assetManifest';

const REQUIRED_LOCALES: AppLocale[] = ['en', 'te', 'hi', 'ta', 'kn', 'ml'];

function run() {
  // 1. All 6 languages contain non-empty translations for key updated copy
  for (const code of REQUIRED_LOCALES) {
    const s = STRINGS[code];
    assert.ok(s, `Missing strings for ${code}`);
    assert.ok(s.navHome && s.navAnatomy && s.navRxScan && s.navCareGuide && s.navScan && s.navReportScan && s.navIndex && s.navMyOp);
    assert.ok(s.layerOverview && s.layerBones && s.layerMuscles && s.layerNerves && s.layerSkin && s.layerOrgans && s.layerVessels);
    assert.ok(s.scanNoObviousAbnormality && s.scanUnclearRequest && s.scanCannotDetectInternal);
    assert.ok(s.rxInfoTitle && s.rxInfoEmpty && s.rxOpenScanner);
    assert.ok(s.selectHospitalLabel && s.directionsLabel && s.callEmergency112);
  }
  assert.equal(
    STRINGS.en.scanNoObviousAbnormality,
    'No obvious external abnormality is visible in this photo. This does not rule out an underlying medical problem.'
  );
  assert.equal(
    STRINGS.en.rxInfoEmpty,
    "Upload a doctor's prescription to view medicine details."
  );

  // 2. All 7 age groups with Male & Female notes
  const expectedAges = [
    'early_childhood',
    'childhood',
    'teenager',
    'young_adult',
    'middle_adult',
    'older_adult',
    'advanced_older_adult',
  ] as const;
  for (const age of expectedAges) {
    const note = AGE_DEVELOPMENT_NOTES[age];
    assert.ok(note, `Missing age development note for ${age}`);
    assert.ok(note.skeleton && note.muscles && note.nervesAndOrgans);
    assert.ok(note.sexSpecificNote.male && note.sexSpecificNote.female);
  }

  // 3. Verified adult counts & no fake fixed counts for peripheral nerves / vessels
  assert.match(VERIFIED_ADULT_COUNTS.fullSkeleton, /206/);
  assert.match(VERIFIED_ADULT_COUNTS.skull, /22.*8.*14/);
  assert.match(VERIFIED_ADULT_COUNTS.handAndWrist, /27.*8.*5.*14/);
  assert.match(VERIFIED_ADULT_COUNTS.cranialNerves, /12 pairs/);
  assert.match(VERIFIED_ADULT_COUNTS.spinalNerves, /31 pairs/);
  assert.match(VERIFIED_ADULT_COUNTS.peripheralNerves, /No single fixed count/i);
  assert.match(VERIFIED_ADULT_COUNTS.bloodVessels, /No single fixed total count/i);

  // 4. All 8 requested muscles present with 6-language names
  const requiredMuscles = [
    'Frontalis',
    'Temporalis',
    'Masseter',
    'Deltoid',
    'Biceps brachii',
    'Triceps brachii',
    'Quadriceps femoris',
    'Gastrocnemius',
  ];
  for (const name of requiredMuscles) {
    const found = INTERACTIVE_ANATOMY_ITEMS.find(
      (i) => i.layer === 'muscles' && i.anatomicalName.toLowerCase().includes(name.toLowerCase())
    );
    assert.ok(found, `Missing muscle entry: ${name}`);
    for (const code of REQUIRED_LOCALES) {
      assert.ok(getLocalizedStructureName(found, code).length > 0, `Missing ${code} label for ${name}`);
    }
  }

  // 5. Eye != Brain, Hand != Generic, Nerves vs Veins separated
  const eyeItem = INTERACTIVE_ANATOMY_ITEMS.find((i) => i.structureId === 'bone_eye_orbit');
  assert.ok(eyeItem && eyeItem.regionId === 'eyes');
  const eyeAsset = resolveAnatomyAsset({ regionId: 'eyes', layer: 'overview', orientation: 'front' });
  assert.ok(eyeAsset.asset?.src, 'Eyes asset should resolve');
  assert.doesNotMatch(eyeAsset.asset.title.toLowerCase(), /brain/);

  const handItem = INTERACTIVE_ANATOMY_ITEMS.find((i) => i.structureId === 'bone_hand_wrist');
  assert.ok(handItem && handItem.regionId === 'hand_right');

  const nerves = INTERACTIVE_ANATOMY_ITEMS.filter((i) => i.layer === 'nerves');
  const vessels = INTERACTIVE_ANATOMY_ITEMS.filter((i) => i.layer === 'vessels');
  assert.ok(nerves.length >= 4 && nerves.every((n) => n.vesselKind === 'nerve'));
  assert.ok(vessels.length >= 4 && vessels.every((v) => v.vesselKind === 'artery' || v.vesselKind === 'vein'));

  // 6. Honest overview asset coverage report (no hidden gaps!)
  const coverage = getOverviewAssetCoverageSummary();
  console.log(
    `interactiveAnatomy.test.ts: PASS | Overview coverage: ${coverage.availableCount}/${coverage.totalCombinations} exact age×sex×view plates (${coverage.missingKeys.length} pending)`
  );
  console.log(`Pending overview plates: ${coverage.missingKeys.join(', ')}`);
}

run();
