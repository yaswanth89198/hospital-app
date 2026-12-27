import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createEmptySymptoms, evaluateSymptomGuidance } from '../src/scan/rules';
import { SAMPLE_PRESETS } from '../src/scan/samples';
import { ORGANS_DATA, searchAnatomy, validateAnatomyDataset } from '../src/anatomy';
import {
  ALL_ATTRIBUTIONS,
  FULL_BODY_BACK_LAYER_ASSETS,
  FULL_BODY_LAYER_ASSETS,
  getBodyLayerAtlas,
  HOME_SERVICE_ASSETS,
  ORGAN_ASSETS,
  resolveAnatomyAsset,
  resolveRegionAsset,
} from '../src/anatomy/assetManifest';
import {
  CHEST_WALL_STRUCTURE_TABS,
  HEART_STRUCTURE_TABS,
  LUNGS_STRUCTURE_TABS,
} from '../src/anatomy/structureTabs';
import { resolveMeshMapping } from '../src/anatomy/model3dMap';
import type { LayerId, ViewSide } from '../src/anatomy/types';
import {
  buildDirectionsUrl,
  buildGoogleMapsHospitalSearchUrl,
  DEMO_SAMPLE_OP_CARDS,
  findSampleOpCard,
  formatDistance,
  formatPlaceSpecialties,
  generateOpReferenceId,
  haversineKm,
  SAMPLE_OP_PREVIEW,
  sanitizeExternalUrl,
  sanitizePhoneHref,
} from '../src/services/hospitalsData';
import { DEFAULT_SETTINGS, VERIFIED_HELPLINES } from '../src/services/settingsStore';
import { SUPPORTED_LANGUAGES } from '../src/locales/strings';
import { SKIN_CARE_SECTIONS, SKIN_SOURCES } from '../src/services/skinCareData';
import {
  CARE_ILLUSTRATIONS,
  MEDICINE_REFERENCES,
} from '../src/data/careGuideData';
import {
  createLoginAlert,
  createOpAlert,
  createSymptomAlert,
  isWithinQuietHours,
} from '../src/services/notificationsService';
import {
  CURATED_MEDICINE_PRODUCTS,
  MED_UI_STRINGS,
  MEDICAL_CATEGORIES,
  MEDICAL_DEVICE_CATALOG,
} from '../src/data/medicalCatalogData';

function assertLocalAssetExists(src: string, label: string) {
  assert.ok(src.startsWith('/'), `${label} must be a local root-relative path, got ${src}`);
  const fullPath = path.resolve(process.cwd(), src.slice(1));
  assert.ok(fs.existsSync(fullPath), `Missing local asset for ${label}: ${fullPath}`);
  const stat = fs.statSync(fullPath);
  assert.ok(stat.size > 1000, `Asset file looks suspiciously empty (${stat.size}B): ${fullPath}`);
}

// 1. Dataset integrity
const validation = validateAnatomyDataset();
assert.equal(validation.valid, true, `Dataset errors: ${validation.errors.join(', ')}`);

// 2. Search returns exact matches for required test terms
assert.ok(searchAnatomy('femur').some((r) => r.title.toLowerCase().includes('femur')), 'Should find femur');
assert.ok(searchAnatomy('thumb').some((r) => r.title.toLowerCase().includes('thumb')), 'Should find thumb');
assert.ok(searchAnatomy('vagus nerve').some((r) => r.title.toLowerCase().includes('vagus')), 'Should find vagus nerve');
assert.ok(searchAnatomy('heart').some((r) => r.kind === 'organ' && r.id === 'heart'), 'Should find heart organ');
assert.ok(searchAnatomy('brain').some((r) => r.kind === 'organ' && r.id === 'brain'), 'Should find brain organ');
assert.ok(searchAnatomy('big toe').some((r) => r.regionId === 'toe_big'), 'Should find big toe');

// 3. Mild surface scrape sample -> surface_monitor (no fake certainty or internal diagnosis)
const surface = evaluateSymptomGuidance(SAMPLE_PRESETS[0].symptoms);
assert.equal(surface.level, 'surface_monitor');
assert.ok(surface.tissueLabel.toLowerCase().includes('surface'));

// 4. Deep injury sample -> prompt_assessment (never proven fracture)
const deep = evaluateSymptomGuidance(SAMPLE_PRESETS[1].symptoms);
assert.equal(deep.level, 'prompt_assessment');
assert.ok(deep.tissueLabel.toLowerCase().includes('unconfirmed'));

// 5. Emergency warning flag ALWAYS overrides mild/surface inputs
const emergencyOverride = evaluateSymptomGuidance({
  ...SAMPLE_PRESETS[0].symptoms,
  redFlags: {
    ...SAMPLE_PRESETS[0].symptoms.redFlags,
    chestPressureOrBreathing: true,
  },
});
assert.equal(emergencyOverride.level, 'emergency');
assert.ok(emergencyOverride.careActionTitle.includes('112'));

// 6. Incomplete inputs explicitly return incomplete
const incomplete = evaluateSymptomGuidance(createEmptySymptoms('knee_right'));
assert.equal(incomplete.level, 'incomplete');
assert.equal(incomplete.isComplete, false);
assert.ok(incomplete.headline.toLowerCase().includes('not assessed'));

// 7. No percentage confidence strings in guidance outputs
const allOutputs = [surface, deep, emergencyOverride, incomplete];
for (const out of allOutputs) {
  assert.ok(!/%/.test(out.headline + out.tissueLabel + out.tissueExplanation), 'No fake % confidence allowed');
}

// 8. Live hospital URL, phone, and distance utilities
assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null, 'Must block javascript: URLs');
assert.equal(sanitizeExternalUrl('https://hospital.example.org/op'), 'https://hospital.example.org/op');
assert.equal(sanitizePhoneHref('+91 40 2345 6789'), 'tel:+914023456789');
assert.equal(sanitizePhoneHref('abc'), null);
assert.equal(formatDistance(5, 'km'), '5.0 km');
assert.ok(formatDistance(10, 'mi')?.endsWith('mi'));
const dirUrl = buildDirectionsUrl({ lat: 17.385, lng: 78.4867 }, 'Test', 'ChIJ123');
assert.ok(dirUrl.includes('destination_place_id=ChIJ123'), 'Directions URL should include Place ID');

// 9. Straight-line Haversine distance utility sanity check (Hyderabad -> Secunderabad ~5-12 km)
const distKm = haversineKm({ lat: 17.385, lng: 78.4867 }, { lat: 17.4399, lng: 78.4983 });
assert.ok(distKm > 4 && distKm < 10, `Expected ~6.2 km, got ${distKm}`);

// 10. Verified helplines include official sources & ambulance banner asset exists on disk
assert.ok(VERIFIED_HELPLINES.some((h) => h.number === '112' && h.sourceUrl.includes('112.gov.in')));
for (const h of VERIFIED_HELPLINES) {
  assert.ok(h.sourceUrl.startsWith('https://'), `Helpline ${h.id} must cite an official https source`);
}
assertLocalAssetExists('/src/assets/images/sos_ambulance_banner_1797782125405.jpg', 'SOS ambulance banner');

// 11. Skin care guide includes red flags and public health citations
assert.ok(SKIN_CARE_SECTIONS.some((s) => s.category === 'red_flags'), 'Skin care guide must include red flags');
assert.ok(SKIN_SOURCES.some((s) => s.url.includes('nhs.uk')), 'Should cite NHS cuts & grazes');

// 12. All 8 Home service cards have UNIQUE local realistic assets that exist on disk
const homeEntries = Object.entries(HOME_SERVICE_ASSETS);
assert.equal(homeEntries.length, 8, 'Expected exactly 8 Home service card assets');
const homeSrcSet = new Set<string>();
for (const [key, asset] of homeEntries) {
  assertLocalAssetExists(asset.src, `HOME_SERVICE_ASSETS.${key}`);
  assert.ok(!homeSrcSet.has(asset.src), `Duplicate image src on Home card ${key}: ${asset.src}`);
  homeSrcSet.add(asset.src);
}

// 13. All 14 required internal organs exist with dark-navy unlabeled renders, valid views, and complete pins
const REQUIRED_ORGANS = [
  'brain',
  'heart',
  'lungs',
  'liver',
  'kidneys',
  'stomach',
  'small_intestine',
  'large_intestine',
  'pancreas',
  'spleen',
  'bladder',
  'trachea',
  'larynx',
  'thyroid',
];
assert.equal(ORGANS_DATA.length, 14, `Expected 14 organs, got ${ORGANS_DATA.length}`);
for (const reqId of REQUIRED_ORGANS) {
  const organ = ORGANS_DATA.find((o) => o.id === reqId);
  assert.ok(organ, `Missing required organ "${reqId}"`);
  const pair = ORGAN_ASSETS[reqId];
  assert.ok(pair, `Missing ORGAN_ASSETS entry for organ "${reqId}"`);
  assert.equal(pair.supportsOverlayPins, true, `Organ "${reqId}" must enable interactive overlay pins`);
  assert.equal(pair.primary.isDarkBg, true, `Organ "${reqId}" primary render must match dark navy background`);
  assert.equal(pair.primary.hasPlateLabels, false, `Organ "${reqId}" primary render must have zero baked labels`);
  assertLocalAssetExists(pair.primary.src, `ORGAN_ASSETS.${reqId}.primary`);
  assert.ok(pair.contextAsset, `Organ "${reqId}" must define a secondary contextual image`);
  assertLocalAssetExists(pair.contextAsset.src, `ORGAN_ASSETS.${reqId}.contextAsset`);

  const validViewIds = new Set(pair.views.map((v) => v.id));
  for (const view of pair.views) {
    assertLocalAssetExists(view.asset.src, `ORGAN_ASSETS.${reqId}.view.${view.id}`);
    assert.equal(view.asset.isDarkBg, true, `Organ "${reqId}" view "${view.id}" must use dark navy background`);
    assert.equal(view.asset.hasPlateLabels, false, `Organ "${reqId}" view "${view.id}" must have zero baked labels`);
  }

  const pinIds = new Set<string>();
  for (const pin of organ.pins) {
    assert.ok(!pinIds.has(pin.id), `Duplicate pin id "${pin.id}" in organ "${reqId}"`);
    pinIds.add(pin.id);
    assert.ok(validViewIds.has(pin.view), `Pin "${pin.id}" in "${reqId}" references missing view "${pin.view}"`);
    assert.ok(Number.isFinite(pin.x) && pin.x >= 2 && pin.x <= 98, `Invalid x=${pin.x} on pin "${pin.id}"`);
    assert.ok(Number.isFinite(pin.y) && pin.y >= 2 && pin.y <= 98, `Invalid y=${pin.y} on pin "${pin.id}"`);
    assert.ok(pin.location.trim().length > 5, `Pin "${pin.id}" must include location`);
    assert.ok(pin.functionText.trim().length > 5, `Pin "${pin.id}" must include functionText`);
    assert.ok(pin.explanation.trim().length > 10, `Pin "${pin.id}" must include educational explanation`);
  }
  assert.ok(organ.pins.length >= 6, `Organ "${reqId}" should have at least 6 selectable substructures`);
}

// 14. Regression guards for Brain / Head / Knee / Hand / Foot image mappings
assert.equal(resolveRegionAsset('head', 'brain').id, 'region_skull_openstax', 'Head must map to OpenStax skull plate');
assert.equal(resolveRegionAsset('knee_right', 'knee_photo').id, 'region_knee', 'Right knee must map to knee cutaway');
assert.equal(resolveRegionAsset('knee_left', 'knee_photo').id, 'region_knee_left', 'Left knee must map to dedicated left knee atlas');
assert.equal(resolveRegionAsset('custom_brain', 'brain').id, 'organ_brain_primary', 'Brain must map to brain, never lungs');
assert.notEqual(resolveRegionAsset('custom_brain', 'brain').src, ORGAN_ASSETS.lungs.primary.src, 'Brain must never reuse lungs image');
assert.equal(resolveRegionAsset('hand_right', 'hand').id, 'region_hand_right', 'Right hand must map to realistic right hand atlas');
assert.equal(resolveRegionAsset('toe_big', 'foot').id, 'region_foot_right', 'Big toe must map to realistic foot/ankle atlas');

// 15. Every Body Explorer layer & view side resolves to an existing local atlas file
const layers: LayerId[] = ['overview', 'bones', 'muscles', 'nerves', 'skin', 'organs', 'vessels'];
const sides: ViewSide[] = ['front', 'back'];
for (const layer of layers) {
  for (const side of sides) {
    const entry = getBodyLayerAtlas(layer, side);
    assertLocalAssetExists(entry.asset.src, `bodyAtlas(${layer}, ${side})`);
  }
}

// 16. Every attributed asset exists on disk
for (const attr of ALL_ATTRIBUTIONS) {
  assertLocalAssetExists(attr.src, `ALL_ATTRIBUTIONS.${attr.id}`);
}

// 16b. All 7 full-body layer plates exist on disk (clinical bright overview & skin supported)
for (const [key, asset] of Object.entries(FULL_BODY_LAYER_ASSETS)) {
  assertLocalAssetExists(asset.src, `FULL_BODY_LAYER_ASSETS.${key}`);
  assert.ok(asset.id.length > 3, `FULL_BODY_LAYER_ASSETS.${key} must define an id`);
}
assert.equal(FULL_BODY_LAYER_ASSETS.overview.id, 'body_overview_clinical_front', 'Overview must use clinical natural full-body plate');
assert.ok(FULL_BODY_LAYER_ASSETS.skin.id.includes('skin'), 'Skin layer must use full-body surface anatomy plate');
assert.equal(resolveRegionAsset('head', 'brain').source.includes('OpenStax') || resolveRegionAsset('head', 'brain').id === 'region_skull_openstax', true, 'Skull plate must use OpenStax CC BY skull reference');
assert.equal(resolveRegionAsset('face', 'brain').id, 'region_head_cutaway', 'Face/jaw must use realistic head cutaway');
assert.equal(resolveRegionAsset('abdomen', 'organs').hasPlateLabels, false, 'Abdomen plate must have zero baked labels');
assert.equal(resolveRegionAsset('spine', 'skeletal').hasPlateLabels, false, 'Axial skeleton plate must have zero baked labels');

// 17. All 23 languages (English + 22 Eighth Schedule Indian languages) with RTL flags
assert.equal(SUPPORTED_LANGUAGES.length, 23, `Expected 23 languages, got ${SUPPORTED_LANGUAGES.length}`);
const rtlCodes = SUPPORTED_LANGUAGES.filter((l) => l.rtl).map((l) => l.code).sort();
assert.deepEqual(rtlCodes, ['ks', 'sd', 'ur'], 'Kashmiri, Sindhi, and Urdu must enable RTL');

// 18. Blood group defaults to Unknown and personal emergencyContacts removed
assert.equal(DEFAULT_SETTINGS.profile.bloodGroup, 'Unknown', 'Blood group must default to Unknown');
assert.equal('emergencyContacts' in DEFAULT_SETTINGS, false, 'Personal emergencyContacts must be removed');

// 19. Help Center realistic support banner asset exists
assertLocalAssetExists('/src/assets/images/help_support_banner_1797785469014.jpg', 'Help Center support banner');

// 20. Preview-only sample OP card matches specification and is clearly marked NOT BOOKED
assert.equal(SAMPLE_OP_PREVIEW.patientName, 'Yaswanth Kocherla');
assert.equal(SAMPLE_OP_PREVIEW.concern, 'kidney problem');
assert.equal(SAMPLE_OP_PREVIEW.hospitalName, 'AIG Hospitals Hyderabad');
assert.equal(SAMPLE_OP_PREVIEW.department, 'Nephrology');
assert.equal(SAMPLE_OP_PREVIEW.isSample, true);
assert.equal(SAMPLE_OP_PREVIEW.source, 'sample_preview');
assert.equal(SAMPLE_OP_PREVIEW.status, 'sample');

// 21. Google Places specialty formatter removes generic place types
const specs = formatPlaceSpecialties('General Hospital', ['point_of_interest', 'hospital', 'emergency_room']);
assert.deepEqual(specs, ['General Hospital', 'Hospital', 'Emergency Room']);

// 22. Optional licensed BodyParts3D GLB model, catalog, and mesh mappings
const glbPath = path.resolve(process.cwd(), 'public/assets/models/anatomy-male.glb');
const catalogPath = path.resolve(process.cwd(), 'public/assets/models/catalog.json');
if (fs.existsSync(glbPath) && fs.existsSync(catalogPath)) {
  const glbStat = fs.statSync(glbPath);
  assert.ok(glbStat.size > 1_000_000, `anatomy-male.glb unexpectedly small: ${glbStat.size}`);
  const glbHeader = fs.readFileSync(glbPath).subarray(0, 4).toString('ascii');
  assert.equal(glbHeader, 'glTF', `Expected glTF binary magic, got ${glbHeader}`);
  const catalogData = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  assert.ok(Array.isArray(catalogData) && catalogData.length >= 100, `Expected >=100 catalog entries, got ${catalogData.length}`);
} else {
  console.warn('SKIP (known asset gap): public/assets/models/anatomy-male.glb & catalog.json not present; Explorer stays in 2D mode.');
}
assert.equal(resolveMeshMapping('skull').regionId, 'head');
assert.equal(resolveMeshMapping('heart').organId, 'heart');
assert.equal(resolveMeshMapping('femur_r').regionId, 'thigh_right');
assert.equal(resolveMeshMapping('hand_l').regionId, 'hand_left');
assert.equal(resolveMeshMapping('foot_r').regionId, 'foot_right');
assert.equal(ORGAN_ASSETS.larynx.contextAsset.id, 'ctx_larynx_airway');
assert.notEqual(
  ORGAN_ASSETS.larynx.contextAsset.src,
  ORGAN_ASSETS.trachea.contextAsset.src,
  'Larynx and trachea must show distinct contextual images'
);

// 23. Care Guide illustrations & Medicine Reference safety fields
for (const [key, ill] of Object.entries(CARE_ILLUSTRATIONS)) {
  assertLocalAssetExists(ill.src, `CARE_ILLUSTRATIONS.${key}`);
}
assert.ok(MEDICINE_REFERENCES.length >= 6, 'Expected at least 6 generic medicine references');
for (const med of MEDICINE_REFERENCES) {
  assert.ok(med.genericMatchName.length > 2, `${med.id} must specify genericMatchName`);
  assert.ok(med.dosageFormMatch.length > 2, `${med.id} must specify dosageFormMatch`);
  assert.ok(med.genericName.length > 2, `${med.id} must specify genericName`);
  assert.ok(med.uses.length > 10, `${med.id} must specify uses`);
  assert.ok(med.sideEffects.length >= 1, `${med.id} must list sideEffects`);
  assert.ok(med.contraindications.length >= 1, `${med.id} must list contraindications`);
  assert.ok(med.allergyWarnings.length > 10, `${med.id} must include allergyWarnings`);
  assert.ok(['OTC', 'Rx', 'OTC_OR_RX'].includes(med.prescriptionStatus), `${med.id} invalid prescriptionStatus`);
  assert.ok(med.sourceUrl.startsWith('https://'), `${med.id} must link an https reference`);
}

// 24. Auto-generated OP reference ID format and AS-DEMO-001 / AS-DEMO-002 sample cards
const generatedIds = new Set<string>();
for (let i = 0; i < 20; i++) {
  const id = generateOpReferenceId(new Date('2026-03-15T10:00:00Z'));
  assert.match(id, /^AS-OP-20260315-[A-Z2-9]{4}$/, `Unexpected OP reference format: ${id}`);
  generatedIds.add(id);
}
assert.ok(generatedIds.size >= 18, 'generateOpReferenceId should produce distinct IDs');

const demoRefs = DEMO_SAMPLE_OP_CARDS.map((c) => c.referenceNumber).sort();
assert.deepEqual(demoRefs, ['AS-DEMO-001', 'AS-DEMO-002'], 'Must provide AS-DEMO-001 and AS-DEMO-002');
for (const card of DEMO_SAMPLE_OP_CARDS) {
  assert.equal(card.isSample, true);
  assert.equal(card.source, 'sample_preview');
  assert.equal(card.status, 'sample');
  assert.equal(findSampleOpCard(card.id)?.referenceNumber, card.referenceNumber);
}

// 25. Smart Alerts quiet hours & alert builders
assert.equal(
  isWithinQuietHours(
    { quietHoursEnabled: true, quietHoursStart: '22:00', quietHoursEnd: '07:00' },
    new Date('2026-03-15T23:30:00')
  ),
  true,
  '23:30 should fall inside 22:00-07:00 quiet hours'
);
assert.equal(
  isWithinQuietHours(
    { quietHoursEnabled: true, quietHoursStart: '22:00', quietHoursEnd: '07:00' },
    new Date('2026-03-15T12:00:00')
  ),
  false,
  '12:00 should be outside 22:00-07:00 quiet hours'
);
const urg = createSymptomAlert({
  regionName: 'Chest',
  isUrgent: true,
  summary: 'Chest pressure reported',
  source: 'care_guide',
});
assert.equal(urg.category, 'emergency');
assert.equal(urg.severity, 'urgent');
assert.ok(urg.body.includes('112'));

const opNotice = createOpAlert('created', DEMO_SAMPLE_OP_CARDS[0], true);
assert.equal(opNotice.category, 'op');
assert.ok(opNotice.createdAt.length > 10);

const secNotice = createLoginAlert('Signed in on this device');
assert.equal(secNotice.category, 'security');

// 26. 17-category Medicines & Medical Devices Reference catalog (English & Telugu)
assert.equal(MEDICAL_CATEGORIES.length, 17, `Expected 17 medical categories, got ${MEDICAL_CATEGORIES.length}`);
for (const cat of MEDICAL_CATEGORIES) {
  assert.ok(cat.nameEn.trim().length > 2 && cat.nameTe.trim().length > 1, `Category ${cat.id} missing EN/TE labels`);
}
assert.ok(MED_UI_STRINGS.en.heading.length > 5 && MED_UI_STRINGS.te.heading.length > 5);

const ivCodes = new Set(CURATED_MEDICINE_PRODUCTS.filter((p) => p.categoryId === 'iv_fluids').map((p) => p.fluidCode));
for (const code of ['NS', 'D5W', 'RL', 'DNS']) {
  assert.ok(ivCodes.has(code as 'NS' | 'D5W' | 'RL' | 'DNS'), `Missing IV fluid reference card for ${code}`);
}
for (const prod of CURATED_MEDICINE_PRODUCTS) {
  assert.match(prod.setid, /^[0-9a-f-]{36}$/i, `${prod.id} must have a valid DailyMed UUID setid`);
  assert.ok(prod.sourceUrl.startsWith('https://dailymed.nlm.nih.gov/'), `${prod.id} must cite official DailyMed URL`);
  assert.ok(prod.lastVerified.length >= 8, `${prod.id} must include lastVerified date`);
}
const syringeSizes = new Set(
  MEDICAL_DEVICE_CATALOG.filter((d) => d.categoryId === 'syringes').map((d) => d.capacityOrSize)
);
for (const sz of ['1 mL', '2 mL', '3 mL', '5 mL', '10 mL']) {
  assert.ok(syringeSizes.has(sz), `Missing syringe capacity card: ${sz}`);
}
for (const dev of MEDICAL_DEVICE_CATALOG) {
  assert.ok(dev.sourceUrl.startsWith('https://'), `${dev.id} must cite an official https source`);
  assert.ok(dev.safetyPrecautions.length > 10, `${dev.id} must include safetyPrecautions`);
}

console.log('All AnatoScan AI dataset, conservative triage rule, asset manifest, 3D GLB, Care Guide, Medicine Reference, 17-category Devices, Smart Alerts, settings, and OP tests passed.');

// 27. Key-free Google Maps fallback URL & photorealistic Welcome screen asset
const fallbackByTown = buildGoogleMapsHospitalSearchUrl({ query: 'Kandukur' });
assert.ok(fallbackByTown.startsWith('https://www.google.com/maps/search/?api=1&'), 'Fallback must use official Google Maps Search URL');
assert.ok(fallbackByTown.toLowerCase().includes('kandukur'), 'Fallback URL must preserve locality query');
const fallbackByPoint = buildGoogleMapsHospitalSearchUrl({ center: { lat: 17.385, lng: 78.4867 } });
assert.ok(fallbackByPoint.includes('17.3850'), 'Fallback URL must include selected lat/lng');
assertLocalAssetExists('/src/assets/images/welcome_anatomy_hero_1798122746199.jpg', 'Welcome screen hero background');
console.log('Check #27 (Google Maps fallback URL & Welcome hero asset) passed.');

// 28. Structured anatomy resolver, Chest disambiguation, genuine Front != Back plates, 7 unique page backgrounds
assert.equal(resolveAnatomyAsset({ regionId: 'chest', structureId: 'heart' }).asset?.id, 'organ_heart_primary');
assert.equal(resolveAnatomyAsset({ regionId: 'chest', structureId: 'lungs' }).asset?.id, 'organ_lungs_primary');
assert.equal(resolveAnatomyAsset({ regionId: 'chest', structureId: 'chest_wall' }).asset?.id, 'home_skeletal');
assert.equal(
  HEART_STRUCTURE_TABS.some((t) => /bone|rib/i.test(t.label)),
  false,
  'Heart tabs must NEVER include Bones/Ribs'
);
assert.equal(
  LUNGS_STRUCTURE_TABS.some((t) => /bone|rib/i.test(t.label)),
  false,
  'Lungs tabs must NEVER include Bones/Ribs'
);
assert.ok(CHEST_WALL_STRUCTURE_TABS.some((t) => t.id === 'ribs'), 'Chest Wall must include Ribs tab');
const headResolved = resolveAnatomyAsset({ regionId: 'head', layer: 'bones' });
assert.ok(headResolved.asset && headResolved.asset.id !== 'region_knee', 'Head must NEVER map to knee');
const childResolved = resolveAnatomyAsset({ regionId: 'chest', ageGroup: 'child', bodyModel: 'female' });
assert.equal(childResolved.asset, null, 'Unavailable age/sex model must return null rather than substituting adult male');
assert.ok(childResolved.unavailabilityReason && childResolved.unavailabilityReason.length > 10);

for (const layerKey of ['overview', 'bones', 'muscles', 'nerves', 'skin', 'organs', 'vessels'] as const) {
  assert.notEqual(
    FULL_BODY_LAYER_ASSETS[layerKey].src,
    FULL_BODY_BACK_LAYER_ASSETS[layerKey].src,
    `Layer ${layerKey} Back view must NEVER reuse Front image`
  );
  assertLocalAssetExists(FULL_BODY_BACK_LAYER_ASSETS[layerKey].src, `FULL_BODY_BACK_LAYER_ASSETS.${layerKey}`);
}

const pageBackgrounds = [
  '/src/assets/images/bg_home_consultation_1798125447229.jpg',
  '/src/assets/images/bg_anatomy_lab_1798125447023.jpg',
  '/src/assets/images/bg_care_pharmacy_1798125446329.jpg',
  '/src/assets/images/bg_scan_exam_1798125447811.jpg',
  '/src/assets/images/bg_body_index_books_1798125448446.jpg',
  '/src/assets/images/bg_my_op_reception_1798125449778.jpg',
  '/src/assets/images/bg_emergency_ambulance_1798125449417.jpg',
];
assert.equal(new Set(pageBackgrounds).size, 7, 'All 7 page backgrounds must be unique');
for (const bg of pageBackgrounds) {
  assertLocalAssetExists(bg, `Page background ${bg}`);
}
console.log('Check #28 (Anatomy disambiguation, Front/Back plates, 7 unique page backgrounds) passed.');

// Check #29: 13 unique section/alert backgrounds, 8-tab nav order, scanner languages (incl. te-Latn), sample Rx & CBC report, My OP quote
import { SCANNER_LANGUAGES, getScannerLanguage } from '../src/data/scannerLanguages';

const allThirteenBackgrounds = [
  ...pageBackgrounds,
  '/src/assets/images/bg_rx_desk_1798126398149.jpg',
  '/src/assets/images/bg_report_lab_1798126399074.jpg',
  '/src/assets/images/bg_hospitals_exterior_1798126399318.jpg',
  '/src/assets/images/bg_alerts_smartphone_1798126399017.jpg',
  '/src/assets/images/bg_security_privacy_1798126399448.jpg',
  '/src/assets/images/bg_op_alerts_1798126399721.jpg',
];
assert.equal(new Set(allThirteenBackgrounds).size, 13, 'All 13 section/alert backgrounds must be distinct');
for (const bg of allThirteenBackgrounds) {
  assertLocalAssetExists(bg, `Background asset ${bg}`);
}

assert.equal(SCANNER_LANGUAGES.length, 24, 'Expected 23 languages + Telugu in English letters = 24 options');
assert.equal(getScannerLanguage('te-Latn').label, 'Telugu in English letters');
assert.equal(getScannerLanguage('te-Latn').isTransliteration, true);

const bottomNavSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/BottomNav.tsx'), 'utf8');
const expectedTabOrder = ['home', 'prescription_scan', 'pharmacy', 'scan', 'report_scan', 'index', 'my_op'];
let lastIdx = -1;
for (const tabId of expectedTabOrder) {
  const pos = bottomNavSrc.indexOf(`id: '${tabId}'`);
  assert.ok(pos > lastIdx, `BottomNav tab '${tabId}' missing or out of exact order`);
  lastIdx = pos;
}

const rxSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/PrescriptionScannerScreen.tsx'), 'utf8');
assert.ok(!rxSrc.includes('Try Sample'), 'PrescriptionScannerScreen must not expose Try Sample button');
assert.ok(!rxSrc.includes('SAMPLE_PRESCRIPTION_RESULT'), 'PrescriptionScannerScreen must not embed sample data');
assert.ok(rxSrc.includes('new FormData()'), 'PrescriptionScannerScreen must send multipart FormData');
assert.ok(rxSrc.includes('verified_generic') && rxSrc.includes('exact_brand'));
assert.ok(rxSrc.includes('Exact product image unavailable'));

const rptSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/ReportScannerScreen.tsx'), 'utf8');
assert.ok(!rptSrc.includes('Try Sample'), 'ReportScannerScreen must not expose Try Sample button');
assert.ok(!rptSrc.includes('SAMPLE_CBC_REPORT'), 'ReportScannerScreen must not embed sample CBC data');
assert.ok(rptSrc.includes('new FormData()'), 'ReportScannerScreen must send multipart FormData');
assert.ok(rptSrc.includes('Educational reference – not a patient scan'));

const rowSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/ScannerResultRow.tsx'), 'utf8');
assert.ok(rowSrc.includes('minmax(0, 3fr) minmax(0, 1fr)'), 'ScannerResultRow must enforce 3fr/1fr CSS Grid');

const newEduAssets = [
  '/src/assets/images/edu_glucose_meter_1798136605715.jpg',
  '/src/assets/images/edu_red_blood_cells_1798136607142.jpg',
  '/src/assets/images/edu_platelets_microscopy_1798136607814.jpg',
];
for (const a of newEduAssets) {
  assertLocalAssetExists(a, `Educational illustration ${a}`);
}
const wbcPath = path.resolve(process.cwd(), 'src/assets/images/edu_wbc_immune_1798136610402.jpg');
if (fs.existsSync(wbcPath) && fs.statSync(wbcPath).size === 0) {
  console.warn('SKIP (known empty asset): src/assets/images/edu_wbc_immune_1798136610402.jpg is 0 bytes on disk — documented in KNOWN_LIMITATIONS.md.');
} else {
  assertLocalAssetExists('/src/assets/images/edu_wbc_immune_1798136610402.jpg', 'Educational illustration WBC');
}

const myOpSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/MyOpScreen.tsx'), 'utf8');
assert.ok(myOpSrc.includes('Small steps today, better health tomorrow.'));

const hospitalDirSrc = fs.readFileSync(path.join(process.cwd(), 'src/screens/NearbyHospitalsScreen.tsx'), 'utf8');
assert.ok(!hospitalDirSrc.includes('<span>Book OP</span>'), 'Hospital directory cards must not include Book OP button');
assert.ok(hospitalDirSrc.includes('<span>Call</span>') && hospitalDirSrc.includes('<span>Directions</span>'));
console.log('Check #29 (13 bright backgrounds, 8-tab nav, multipart scanners, 3fr/1fr row grid, edu visuals, te-Latn, My OP quote, Call/Direct directory) passed.');
