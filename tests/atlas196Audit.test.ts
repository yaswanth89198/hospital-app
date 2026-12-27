import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_ATLAS_AGES,
  ALL_ATLAS_LAYERS,
  ALL_ATLAS_SEXES,
  ALL_ATLAS_VIEWS,
  getStrictAtlasCoverageSummary,
  getStrictAtlasEntry,
  REQUIRED_FULL_BODY_ATLAS_COUNT,
  STRICT_ATLAS_MANIFEST_196,
} from '../src/anatomy/atlasManifest196';
import { getProfileLayerAtlas } from '../src/anatomy/assetManifest';

function readImageDims(filePath: string): { w: number; h: number } | null {
  const buf = fs.readFileSync(filePath);
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) break;
      const m = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (
        (m >= 0xc0 && m <= 0xc3) ||
        (m >= 0xc5 && m <= 0xc7) ||
        (m >= 0xc9 && m <= 0xcb) ||
        (m >= 0xcd && m <= 0xcf)
      ) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  return null;
}

function avgX(points: string): number {
  const xs = points.split(/\s+/).map((p) => Number(p.split(',')[0]));
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const summary = getStrictAtlasCoverageSummary();

check('1. Manifest contains exactly 196 slots (7 × 2 × 2 × 7)', () => {
  assert.equal(REQUIRED_FULL_BODY_ATLAS_COUNT, 196);
  assert.equal(summary.required, 196);
  assert.equal(Object.keys(STRICT_ATLAS_MANIFEST_196).length, 196);
});

check('2. Every mapped asset exists on disk, decodes dimensions, and has zero duplicate SHA-256 bytes', () => {
  const seenHashes = new Map<string, string>();
  for (const entry of Object.values(STRICT_ATLAS_MANIFEST_196)) {
    if (!entry.assetPath) continue;
    const diskPath = path.resolve('.' + entry.assetPath);
    assert.ok(fs.existsSync(diskPath), `Missing file for ${entry.manifestKey}: ${diskPath}`);
    const buf = fs.readFileSync(diskPath);
    assert.ok(buf.length > 0, `Zero-byte file for ${entry.manifestKey}`);
    const sha = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
    assert.equal(sha, entry.sha256Prefix, `SHA mismatch for ${entry.manifestKey}`);
    assert.ok(!seenHashes.has(sha), `Duplicate bytes between ${entry.manifestKey} and ${seenHashes.get(sha)}`);
    seenHashes.set(sha, entry.manifestKey);
    const dims = readImageDims(diskPath);
    assert.ok(dims, `Unable to decode dimensions for ${entry.manifestKey}`);
    assert.equal(dims!.w, entry.widthPx, `Width mismatch for ${entry.manifestKey}`);
    assert.equal(dims!.h, entry.heightPx, `Height mismatch for ${entry.manifestKey}`);
    assert.equal(entry.clinicallyApproved, false, 'Must not fabricate independent clinical approval');
  }
});

check('3. ExplorerScreen removed and BodyFigureSvg retains clean polygon-only regions', () => {
  const svgSrc = fs.readFileSync(path.resolve('src/components/BodyFigureSvg.tsx'), 'utf8');
  assert.equal(fs.existsSync(path.resolve('src/screens/ExplorerScreen.tsx')), false, 'ExplorerScreen.tsx should be removed');
  assert.equal(svgSrc.includes('showNumberedMarkers'), false);
  assert.equal(svgSrc.includes('markerByRegion'), false);
  assert.equal(svgSrc.includes('rounded-full'), false);
  assert.equal(svgSrc.includes('<ellipse'), false);
  assert.equal(svgSrc.includes('<circle'), false);
  assert.ok(svgSrc.includes('<polygon'));
});

check('4. Zero adult-male fallback for child, teenage, female, 60-74, and 75+ internal layers', () => {
  const mustBeNull = [
    ['childhood', 'female', 'front', 'bones'],
    ['childhood', 'female', 'back', 'bones'],
    ['early_childhood', 'female', 'front', 'bones'],
    ['early_childhood', 'male', 'front', 'bones'],
    ['teenager', 'female', 'front', 'organs'],
    ['older_adult', 'male', 'front', 'bones'],
    ['older_adult', 'female', 'front', 'organs'],
    ['advanced_older_adult', 'male', 'back', 'vessels'],
    ['advanced_older_adult', 'female', 'front', 'organs'],
    ['young_adult', 'male', 'back', 'muscles'], // mislabeled anterior plate excluded
  ] as const;

  for (const [age, sex, view, layer] of mustBeNull) {
    const strict = getStrictAtlasEntry(age, sex, view, layer);
    assert.equal(strict.assetPath, null, `Expected null for ${strict.manifestKey}`);
    const legacy = getProfileLayerAtlas(layer, view, age, sex);
    assert.equal(legacy.asset, null, `Expected legacy null for ${strict.manifestKey}`);
    assert.equal(legacy.isSharedInternalReference, false);
  }
});

check('5. Anatomical Left/Right contours match Front and Back conventions and stay inside [0..100]', () => {
  const yaFront = getStrictAtlasEntry('young_adult', 'male', 'front', 'overview');
  const yaBack = getStrictAtlasEntry('young_adult', 'male', 'back', 'overview');

  for (const contour of [...yaFront.regions, ...yaBack.regions]) {
    for (const pair of contour.points.split(/\s+/)) {
      const [xs, ys] = pair.split(',');
      const x = Number(xs);
      const y = Number(ys);
      assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `Out-of-bounds point in ${contour.id}: ${pair}`);
    }
  }

  // Front view: subject's RIGHT hand is viewer's LEFT (x < 50); LEFT hand is viewer's RIGHT (x > 50)
  const frontRHand = yaFront.regions.find((r) => r.id === 'hand_right')!;
  const frontLHand = yaFront.regions.find((r) => r.id === 'hand_left')!;
  assert.ok(avgX(frontRHand.points) < 50);
  assert.ok(avgX(frontLHand.points) > 50);

  // Back view: subject's RIGHT hand is viewer's RIGHT (x > 50); LEFT hand is viewer's LEFT (x < 50)
  const backRHand = yaBack.regions.find((r) => r.id === 'hand_back_right')!;
  const backLHand = yaBack.regions.find((r) => r.id === 'hand_back_left')!;
  assert.ok(avgX(backRHand.points) > 50);
  assert.ok(avgX(backLHand.points) < 50);
});

check('6. Report exact counts for every age × sex × view × layer combination', () => {
  let counted = 0;
  for (const age of ALL_ATLAS_AGES) {
    for (const sex of ALL_ATLAS_SEXES) {
      for (const view of ALL_ATLAS_VIEWS) {
        for (const layer of ALL_ATLAS_LAYERS) {
          assert.ok(getStrictAtlasEntry(age, sex, view, layer));
          counted += 1;
        }
      }
    }
  }
  assert.equal(counted, 196);
});

console.log(`\nALL ${passed} ATLAS 196-SLOT RELEASE-GATE CHECKS PASSED`);
console.log(
  `AUDIT SUMMARY: required=${summary.required} | available_unique=${summary.available} | missing=${summary.missing} | clinically_approved=${summary.clinicallyReviewed}`
);
console.log(`Available keys (${summary.available}):`);
console.log(summary.availableKeys.join(', '));
