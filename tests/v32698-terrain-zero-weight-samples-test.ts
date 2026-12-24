// V3.2698 — smoothness experiment, REVERTED in
// V3.2699 after live A/B failed clearly: FPS
// 7.69/7.62/7.58 vs 8.92/9.12/9.25, gpuP95
// 132.9/134.4/134.6ms vs 116.1/113.9/114.0ms,
// nonShadow 124.0/126.8/126.1ms vs
// 104.3/103.4/100.1ms; drawCalls/triangles fixed,
// zero GL errors, no visual change. The branch had
// skipped atlas/pattern samples at exactly-zero biome
// weight via textureGrad. Although a zero term is
// mathematically vec4(0), the measured branch cost
// was worse, so V3.2699 restored the exact V3.2697
// unconditional shader. This file now pins that the
// failed branch stays out while retaining the zero-
// share and identity measurements as evidence.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { getLandformWeightsAt } from '../src/world3d/worldMath';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2698', num(GAME_VERSION) >= 2698,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32698-terrain-zero-weight-samples-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const make = engine.slice(
  engine.indexOf('private makeTerrainMaterial'),
  engine.indexOf('// V3.7: adjacent kingdoms'));
ok('terrain material found', make.length > 500);
for (const axis of ['x', 'y', 'z', 'w']) {
  ok(`failed zero-weight vBiome.${axis} branch stays reverted`,
    !make.includes(`if (vBiome.${axis} > 0.0)`),
    make.slice(0, 400));
}
ok('failed pattern-skip branch stays reverted',
  !/if \(landW > 0\.0\)/.test(make));
ok('failed textureGrad path stays reverted',
  !make.includes('textureGrad(') &&
  !make.includes('dFdx(qUv)') && !make.includes('dFdy(qUv)'));
ok('unconditional atlas texture2D samples restored',
  /texture2D\(map, qUv/.test(make));
ok('original program cache key restored',
  make.includes("'v36-flow-patterns'") &&
  !/customProgramCacheKey = \(\) => 'v32698/.test(make));

// Zero weights really occur around the founding kingdom;
// the failed branch therefore had real samples to skip,
// yet live GPU still worsened and it was reverted.
let plainZero = 0, plateauZero = 0, desertZero = 0, n = 0;
for (let r = 15; r <= 95; r += 4) {
  for (let k = 0; k < 72; k++) {
    const t = (k / 72) * Math.PI * 2;
    const w = getLandformWeightsAt(
      45 + Math.cos(t) * r, 45 + Math.sin(t) * r);
    if (w.plain === 0) plainZero++;
    if (w.plateau === 0) plateauZero++;
    if (w.desert === 0) desertZero++;
    n++;
  }
}
ok('plain weight exactly zero in a real share of the ring',
  plainZero / n > 0.1, `${plainZero}/${n}`);
ok('plateau weight exactly zero in a real share of the ring',
  plateauZero / n > 0.1, `${plateauZero}/${n}`);
console.log(`INFO zero shares desert=${(desertZero / n).toFixed(3)} ` +
  `plain=${(plainZero / n).toFixed(3)} ` +
  `plateau=${(plateauZero / n).toFixed(3)} n=${n}`);

// Mathematical identity model: skipping zero terms and
// a zero mix factor returns the identical vec4.
type V4 = [number, number, number, number];
const samples: V4[] = [
  [0.8, 0.6, 0.3, 1], [0.2, 0.7, 0.2, 1],
  [0.5, 0.4, 0.35, 1], [0.9, 0.85, 0.6, 1],
];
const pattern: V4 = [0.65, 0.55, 0.4, 1];
function shade(w: V4, skip: boolean): V4 {
  const atlas: V4 = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    if (skip && !(w[i] > 0)) continue;
    for (let c = 0; c < 4; c++) atlas[c] += samples[i][c] * w[i];
  }
  const landW = 1 - w[3];
  if (skip && !(landW > 0)) return atlas;
  const f = 0.38 * landW;
  return atlas.map((v, c) =>
    v + (pattern[c] - v) * f) as V4;
}
const weightSets: V4[] = [
  [0.6, 0, 0.4, 0], [0, 0.5, 0.5, 0], [0.3, 0.7, 0, 0],
  [0, 0, 0, 1], [0.25, 0.25, 0.25, 0.25], [1, 0, 0, 0],
];
ok('skipping zero terms is identical for every weight set',
  weightSets.every((w) => {
    const a = shade(w, false), b = shade(w, true);
    return a.every((v, c) => Object.is(v, b[c]) || v === b[c]);
  }));

// 60-tick simulation: shader must not touch the game.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as any);
}
ok('60-tick simulation runs', sim && typeof sim.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
