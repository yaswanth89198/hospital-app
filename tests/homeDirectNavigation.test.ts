import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BODY_SYSTEMS_DETAIL_DATA,
  BODY_SYSTEM_LIST,
  MUSCLE_GROUPS,
} from '../src/data/bodySystemsData';
import { ORGAN_ASSETS } from '../src/anatomy/assetManifest';
import { ORGANS_DATA } from '../src/anatomy';

const root = process.cwd();
let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL  ${name}\n  ->`, (err as Error).message);
    failed++;
  }
}

test('All 14 ORGANS_DATA entries exist with verified local primary images > 1KB', () => {
  assert.equal(ORGANS_DATA.length, 14, `Expected 14 organs, got ${ORGANS_DATA.length}`);
  for (const organ of ORGANS_DATA) {
    const asset = ORGAN_ASSETS[organ.id];
    assert.ok(asset?.primary?.src, `Missing ORGAN_ASSETS primary for ${organ.id}`);
    const abs = path.join(root, asset.primary.src.replace(/^\//, ''));
    assert.ok(fs.existsSync(abs), `Missing file on disk: ${abs}`);
    const sz = fs.statSync(abs).size;
    assert.ok(sz > 1000, `Asset too small (${sz}B): ${abs}`);
  }
});

test('All 10 direct body systems exist with valid views, structures, and images > 1KB', () => {
  const required = [
    'muscular',
    'skeletal',
    'nervous',
    'skin',
    'vessels',
    'eyes',
    'ears',
    'hands',
    'feet',
    'spine_joints',
  ];
  assert.equal(BODY_SYSTEM_LIST.length, 10);
  for (const id of required) {
    const sys = BODY_SYSTEMS_DETAIL_DATA[id as keyof typeof BODY_SYSTEMS_DETAIL_DATA];
    assert.ok(sys, `Missing system ${id}`);
    assert.ok(sys.cardImage.startsWith('/src/assets/images/'));
    const cardPath = path.join(root, sys.cardImage.replace(/^\//, ''));
    assert.ok(fs.existsSync(cardPath) && fs.statSync(cardPath).size > 1000, `Broken cardImage: ${cardPath}`);
    assert.ok(sys.views.length >= 1, `${id} has no views`);
    for (const v of sys.views) {
      const vp = path.join(root, v.src.replace(/^\//, ''));
      assert.ok(fs.existsSync(vp) && fs.statSync(vp).size > 1000, `Broken view image: ${vp}`);
    }
    assert.ok(sys.structures.length >= 3, `${id} should have >= 3 detailed structures`);
    for (const s of sys.structures) {
      if (s.imageSrc) {
        const sp = path.join(root, s.imageSrc.replace(/^\//, ''));
        assert.ok(fs.existsSync(sp) && fs.statSync(sp).size > 1000, `Broken structure close-up: ${sp}`);
      }
      assert.ok(s.location && s.functionText && s.nerveSupply && s.bloodSupply && s.explanation);
    }
  }
});

test('Muscular System includes Front/Back views, Superficial/Deep layers, and all 6 muscle groups', () => {
  const m = BODY_SYSTEMS_DETAIL_DATA.muscular;
  assert.equal(m.isMuscular, true);
  assert.ok(m.views.some((v) => v.id === 'front'), 'Missing front muscular view');
  assert.ok(m.views.some((v) => v.id === 'back'), 'Missing back muscular view');
  assert.ok(m.structures.some((s) => s.layer === 'superficial'), 'Missing superficial muscles');
  assert.ok(m.structures.some((s) => s.layer === 'deep'), 'Missing deep muscles');
  assert.equal(MUSCLE_GROUPS.length, 6, 'Expected 6 regional muscle groups');
  for (const grp of MUSCLE_GROUPS) {
    assert.ok(
      m.structures.some((s) => s.muscleGroup === grp.id),
      `Missing muscle entries for group ${grp.id}`
    );
  }
});

test('Zero "Back to explorer" strings remain in src/', () => {
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
      const full = path.join(dir, d.name);
      if (d.isDirectory()) return d.name === 'assets' ? [] : walk(full);
      return /\.(ts|tsx)$/.test(d.name) ? [full] : [];
    });
  for (const file of walk(path.join(root, 'src'))) {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(
      !/back to explorer/i.test(text),
      `Found leftover "Back to explorer" in ${path.relative(root, file)}`
    );
  }
});

test('OrganDetailView preserves Heart reference design and uses "Back to Home"', () => {
  const content = fs.readFileSync(path.join(root, 'src/components/OrganDetailView.tsx'), 'utf8');
  assert.ok(content.includes('<span>Back to Home</span>'));
  assert.ok(content.includes('ORGAN_ASSETS[organ.id]'));
  assert.ok(content.includes('cropScale'));
});

test('HomeScreen wires all 24 direct interactive organ/system cards without Explorer routes', () => {
  const content = fs.readFileSync(path.join(root, 'src/screens/HomeScreen.tsx'), 'utf8');
  for (const fn of ['heart', 'brain', 'lungs', 'liver', 'kidneys', 'stomach', 'pancreas', 'small_intestine', 'large_intestine', 'spleen', 'bladder', 'trachea', 'larynx', 'thyroid']) {
    assert.ok(content.includes(`organCard('${fn}'`), `Missing Home organ card for ${fn}`);
  }
  for (const sys of ['muscular', 'skeletal', 'nervous', 'skin', 'vessels', 'eyes', 'ears', 'hands', 'feet', 'spine_joints']) {
    assert.ok(content.includes(`systemCard('${sys}'`), `Missing Home system card for ${sys}`);
  }
  assert.ok(!content.includes('ExplorerScreen'));
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
