// V3.2754 — sunrise and sunset palettes must differ (dev only).
// Proven at head V3.2753 (e3dfeafa): mirrored dawn 05:45 and
// dusk 18:15 have equal darkness/elevation, and one shared
// GOLDEN palette made sun/sky/fog/hemi colours bit-identical —
// two of the owner's four lighting modes were the same mode.
// Law: dawn is pale peach, dusk stays deep amber; noon anchor
// and full night are untouched. No economy/Firebase change.
// Public V0.08 untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const hex = (v: number) => '0x' + v.toString(16).padStart(6, '0');
const chan = (v: number) => [(v >> 16) & 255, (v >> 8) & 255, v & 255];
const dist = (a: number, b: number) =>
  chan(a).reduce((s, c, i) => s + Math.abs(c - chan(b)[i]), 0);

ok('version at least V3.2754',
  Number(GAME_VERSION.replace('V3.', '')) >= 2754, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32754-dawn-dusk-distinct-test.ts'"));

const dawn = evaluateSkyState(5.75 * 3600); // 05:45
const dusk = evaluateSkyState(18.25 * 3600); // 18:15, mirrored
console.log(`MEASURE dawn sun=${hex(dawn.sunColorHex)} sky=${hex(dawn.skyColorHex)} fog=${hex(dawn.fogColorHex)}`);
console.log(`MEASURE dusk sun=${hex(dusk.sunColorHex)} sky=${hex(dusk.skyColorHex)} fog=${hex(dusk.fogColorHex)}`);
ok('mirrored darkness equal (fair comparison)',
  Math.abs(dawn.darkness - dusk.darkness) < 1e-9,
  `${dawn.darkness} vs ${dusk.darkness}`);
ok('phases are dawn vs dusk',
  dawn.phase === 'dawn' && dusk.phase === 'dusk');
for (const k of ['sunColorHex', 'skyColorHex', 'fogColorHex',
  'hemiSkyHex', 'hemiGroundHex'] as const) {
  ok(`${k} dawn != dusk visibly`, dist(dawn[k], dusk[k]) >= 12,
    `${hex(dawn[k])} vs ${hex(dusk[k])} dist=${dist(dawn[k], dusk[k])}`);
}
// Dawn reads paler/cooler than dusk: less red dominance.
const redDom = (v: number) => chan(v)[0] - chan(v)[2];
ok('dawn sun less red-dominant than dusk sun',
  redDom(dawn.sunColorHex) < redDom(dusk.sunColorHex),
  `${redDom(dawn.sunColorHex)} vs ${redDom(dusk.sunColorHex)}`);

// Anchors untouched: noon and full night exactly as before.
const noon = evaluateSkyState(12 * 3600);
ok('noon anchor untouched',
  noon.sunColorHex === 0xffd9a0 && noon.darkness === 0 &&
  noon.sunIntensity === 2.55 && noon.phase === 'day');
const night = evaluateSkyState(21 * 3600);
ok('21:00 full night, lamps full',
  night.darkness === 1 && night.lampGlow === 1 &&
  night.phase === 'night' && night.isNight);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
