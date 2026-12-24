// V3.2699 — smoothness only: revert the V3.2698
// zero-weight terrain-sample branch after its live A/B
// failed clearly. Instinct measured FPS
// 7.69/7.62/7.58 vs 8.92/9.12/9.25, gpuP95
// 132.9/134.4/134.6ms vs 116.1/113.9/114.0ms, and
// nonShadow 124.0/126.8/126.1ms vs
// 104.3/103.4/100.1ms, with drawCalls/triangles fixed,
// zero GL errors, and no terrain/building change.
// The V3.2698 slice condition was explicit: if the
// nonShadow drop did not happen, revert the branch
// instead of keeping it on hope. This restores the
// exact V3.2697 unconditional five-sample shader and
// its program cache key; no visual/economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2699', num(GAME_VERSION) >= 2699,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32699-terrain-zero-weight-revert-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const make = engine.slice(
  engine.indexOf('private makeTerrainMaterial'),
  engine.indexOf('// V3.7: adjacent kingdoms'));
ok('terrain material found', make.length > 500);

const atlasTerms = [
  'texture2D(map, qUv + vec2(0.0, 0.5)) * vBiome.x',
  'texture2D(map, qUv + vec2(0.5, 0.5)) * vBiome.y',
  'texture2D(map, qUv + vec2(0.0, 0.0)) * vBiome.z',
  'texture2D(map, qUv + vec2(0.5, 0.0)) * vBiome.w',
];
for (const term of atlasTerms) {
  ok(`unconditional atlas sample restored: ${term.slice(-8)}`,
    make.includes(term));
}
ok('unconditional pattern sample restored',
  make.includes(
    'vec4 patternSample = texture2D(uPatternAtlas, pUv);'));
ok('original land-weight mix restored',
  make.includes(
    'diffuseColor *= mix(atlasSample, patternSample, 0.38 * landW);'));
ok('zero-weight branches removed',
  !/if \(vBiome\.[xyzw] > 0\.0\)/.test(make) &&
  !/if \(landW > 0\.0\)/.test(make));
ok('textureGrad branch path removed',
  !make.includes('textureGrad(') &&
  !make.includes('dFdx(qUv)') &&
  !make.includes('dFdy(qUv)') &&
  !make.includes('dFdx(pUv)') &&
  !make.includes('dFdy(pUv)'));
ok('original program cache key restored',
  make.includes(
    "mat.customProgramCacheKey = () => 'v36-flow-patterns';") &&
  !make.includes('v32698-zero-weight-samples'));

// 60-tick simulation: shader revert must not touch the game.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as any);
}
ok('60-tick simulation runs', sim && typeof sim.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
