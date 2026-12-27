import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ANATOMY_SCIENTIFIC_FACTS,
  COMPLETE_ANATOMY_STRUCTURES,
  getStructuresForRegionAndLayer,
  queryAnatomyStructures,
} from '../src/anatomy/completeAnatomyDataset';
import { getContoursForAtlasProfile } from '../src/anatomy/atlasRegions';
import { getStrictAtlasCoverageSummary } from '../src/anatomy/atlasManifest196';
import { STRINGS } from '../src/locales/strings';
import { CURATED_MEDICINE_PRODUCTS, MEDICAL_CATEGORIES, MEDICAL_DEVICE_CATALOG } from '../src/data/medicalCatalogData';
import { MEDICINE_REFERENCES } from '../src/data/careGuideData';
import {
  addToInquiryCart,
  getEducationalGenericCatalog,
  loadInquiryCart,
  loadSavedProducts,
  removeFromInquiryCart,
  toggleSavedProduct,
  updateInquiryCartQty,
} from '../src/services/pharmacyStore';
import { MEDICINE_CATEGORIES, OFFICIAL_PHARMACY_SOURCES } from '../src/services/pharmacyTypes';

// Minimal in-memory localStorage mock for Node test runner
const memStore = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => memStore.get(k) ?? null,
  setItem: (k: string, v: string) => {
    memStore.set(k, v);
  },
  removeItem: (k: string) => {
    memStore.delete(k);
  },
  clear: () => memStore.clear(),
  key: (i: number) => Array.from(memStore.keys())[i] ?? null,
  get length() {
    return memStore.size;
  },
} as Storage;

// 1. Structured anatomy dataset count, Telugu labels, non-fabricated clinical review status, and 0 missing local images
assert.ok(
  COMPLETE_ANATOMY_STRUCTURES.length >= 47,
  `Expected >= 47 structured anatomy records, got ${COMPLETE_ANATOMY_STRUCTURES.length}`
);
const seenIds = new Set<string>();
for (const item of COMPLETE_ANATOMY_STRUCTURES) {
  assert.ok(!seenIds.has(item.structureId), `Duplicate structureId: ${item.structureId}`);
  seenIds.add(item.structureId);
  assert.ok(item.englishName.trim().length > 2, `Missing englishName on ${item.structureId}`);
  assert.ok(item.teluguName.trim().length > 1, `Missing teluguName on ${item.structureId}`);
  assert.ok(item.scientificName.trim().length > 2, `Missing scientificName on ${item.structureId}`);
  assert.equal(item.reviewStatus, 'educational_reference_pending_clinical_review');
  if (item.referenceImagePath) {
    const abs = path.resolve(process.cwd(), item.referenceImagePath.slice(1));
    assert.ok(fs.existsSync(abs), `Missing reference image for ${item.structureId}: ${abs}`);
    assert.ok(fs.statSync(abs).size > 1000, `Empty reference image for ${item.structureId}: ${abs}`);
  }
}

// 2. Scientific invariants: skull (8 cranial + 14 facial = 22), brain = zero bones, hand = 27, foot = 26, pediatric ossification, skin 5 vs 4
assert.ok(ANATOMY_SCIENTIFIC_FACTS.skull.includes('22') && ANATOMY_SCIENTIFIC_FACTS.skull.includes('8') && ANATOMY_SCIENTIFIC_FACTS.skull.includes('14'));
assert.ok(ANATOMY_SCIENTIFIC_FACTS.childSkeleton.includes('270–300') && ANATOMY_SCIENTIFIC_FACTS.childSkeleton.includes('not fewer'));
assert.ok(ANATOMY_SCIENTIFIC_FACTS.hand.includes('27') && ANATOMY_SCIENTIFIC_FACTS.hand.includes('8 carpals'));
assert.ok(ANATOMY_SCIENTIFIC_FACTS.foot.includes('26') && ANATOMY_SCIENTIFIC_FACTS.foot.includes('7 tarsals'));

const brain = COMPLETE_ANATOMY_STRUCTURES.find((s) => s.structureId === 'organ_brain_overview');
assert.ok(brain && /no bones/i.test(brain.description), 'Brain must explicitly state it contains no bones');

const skullBones = getStructuresForRegionAndLayer('head', 'bones');
assert.equal(skullBones.length, 14, `Expected 14 distinct skull bone group/individual records (6 cranial + 8 facial entries covering 22 total), got ${skullBones.length}`);

const thickSkin = COMPLETE_ANATOMY_STRUCTURES.find((s) => s.structureId === 'skin_thick_palmar_plantar');
const thinSkin = COMPLETE_ANATOMY_STRUCTURES.find((s) => s.structureId === 'skin_thin_general');
assert.ok(thickSkin?.count?.includes('5') && /lucidum/i.test(thickSkin.description), 'Thick skin must note 5 layers incl. stratum lucidum');
assert.ok(thinSkin?.count?.includes('4') && /NO stratum lucidum/i.test(thinSkin.description), 'Thin skin must note 4 layers without stratum lucidum');

// Eye orbit maps to eye structures, never brain
const eyeOrgans = getStructuresForRegionAndLayer('eyes', 'organs');
assert.ok(eyeOrgans.some((s) => s.structureId === 'eye_globe_optic'));
assert.ok(!eyeOrgans.some((s) => s.structureId === 'organ_brain_overview'));

// Query helper check
assert.ok(queryAnatomyStructures({ regionId: 'hand_right', system: 'bones' }).length >= 5);
assert.ok(queryAnatomyStructures({ q: 'scaphoid' }).some((s) => s.structureId === 'hand_scaphoid'));

// 3. New Front & Back contours exist and preserve strict anatomical Left/Right orientation
const frontContours = getContoursForAtlasProfile('adult', 'front');
const backContours = getContoursForAtlasProfile('adult', 'back');

function meanX(points: string): number {
  const xs = points
    .trim()
    .split(/\s+/)
    .map((pair) => Number(pair.split(',')[0]))
    .filter((n) => Number.isFinite(n));
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

for (const reqFront of ['face', 'jaw', 'brain', 'heart_region', 'lung_right', 'lung_left']) {
  assert.ok(frontContours.some((c) => c.id === reqFront), `Missing Front contour: ${reqFront}`);
}
for (const reqBack of ['upper_back', 'middle_back', 'triceps_right', 'triceps_left', 'sole_right', 'sole_left']) {
  assert.ok(backContours.some((c) => c.id === reqBack), `Missing Back contour: ${reqBack}`);
}

const frontRightLung = frontContours.find((c) => c.id === 'lung_right')!;
const frontLeftLung = frontContours.find((c) => c.id === 'lung_left')!;
assert.ok(meanX(frontRightLung.points) < 50, `Front lung_right must be viewer-left (x<50), got ${meanX(frontRightLung.points)}`);
assert.ok(meanX(frontLeftLung.points) > 50, `Front lung_left must be viewer-right (x>50), got ${meanX(frontLeftLung.points)}`);

const backTricepsRight = backContours.find((c) => c.id === 'triceps_right')!;
const backTricepsLeft = backContours.find((c) => c.id === 'triceps_left')!;
assert.ok(meanX(backTricepsRight.points) > 50, `Back triceps_right must be viewer-right (x>50), got ${meanX(backTricepsRight.points)}`);
assert.ok(meanX(backTricepsLeft.points) < 50, `Back triceps_left must be viewer-left (x<50), got ${meanX(backTricepsLeft.points)}`);

// 4. 196-slot atlas audit stays strictly honest
const audit = getStrictAtlasCoverageSummary();
assert.equal(audit.required, 196);
assert.equal(audit.clinicallyReviewed, 0);
assert.equal(audit.available + audit.missing, 196);

// 5. Exact required Scan result copy
assert.equal(
  STRINGS.en.scanNoObviousAbnormality,
  'No obvious external abnormality is visible in this photo. This does not rule out an underlying medical problem.'
);
assert.ok(STRINGS.te.scanNoObviousAbnormality.trim().length > 10);

// 6. Smart Pharmacy preserves ALL 44 reference records (22 curated + 14 devices + 8 generic), NLEM link, 'Oral liquids' category, and Saved/Cart helpers
const pharmacyCatalog = getEducationalGenericCatalog();
const expectedTotal =
  CURATED_MEDICINE_PRODUCTS.length + MEDICAL_DEVICE_CATALOG.length + MEDICINE_REFERENCES.length;
assert.equal(expectedTotal, 44, `Expected 44 combined source reference records, got ${expectedTotal}`);
assert.equal(pharmacyCatalog.length, 44, `Expected 44 merged Smart Pharmacy items, got ${pharmacyCatalog.length}`);
assert.ok(MEDICINE_CATEGORIES.some((c) => c.label === 'Oral liquids'), 'Category must use standardized label "Oral liquids"');
assert.ok(OFFICIAL_PHARMACY_SOURCES.some((s) => s.id === 'nlem' && s.url.startsWith('https://')), 'Must include official NLEM link');

memStore.clear();
assert.equal(loadSavedProducts().length, 0);
const savedAfterAdd = toggleSavedProduct(pharmacyCatalog[0]);
assert.ok(savedAfterAdd.some((x) => x.productId === pharmacyCatalog[0].id));
const savedAfterRemove = toggleSavedProduct(pharmacyCatalog[0]);
assert.equal(savedAfterRemove.length, 0);

const cartAfterAdd = addToInquiryCart(pharmacyCatalog[0], 2);
assert.equal(cartAfterAdd.length, 1);
assert.equal(cartAfterAdd[0].quantity, 2);
const cartUpdated = updateInquiryCartQty(pharmacyCatalog[0].id, 25);
assert.equal(cartUpdated[0].quantity, 20, 'Inquiry cart qty must clamp to max 20');
const cartCleared = removeFromInquiryCart(pharmacyCatalog[0].id);
assert.equal(cartCleared.length, 0);
assert.equal(loadInquiryCart().length, 0);

console.log(
  `completeAnatomy.test.ts PASSED (${COMPLETE_ANATOMY_STRUCTURES.length} structures, ${audit.available}/${audit.required} unique atlas slots, ${pharmacyCatalog.length} pharmacy reference records).`
);
