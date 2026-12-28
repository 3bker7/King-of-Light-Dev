// V3.2759 — v3436 night band truth (dev only).
// Proven at head V3.2758 (6362fa71): legacy v3436 failed 6
// asserts at 19:44, 20:09, 04:18 demanding env 0.5..0.6,
// exposure 0.95..1.05, sun 0.5..0.8, hemi 0.45..0.7 — stale
// bright-night ranges. Later deliberate law deepened night:
// readable band sun 0.25..0.38, hemi 0.22..0.34, exposure
// 0.82..0.9, env 0.25..0.45, lamps full at night, off noon,
// sunrise != sunset (V3.2754). Live values 0.34/0.30/0.88/
// 0.34 sit inside that band — no player defect; raising
// light back would re-break the owner's darker night.
// Palace offices / bridge demolish / crown asserts in v3436
// were already passing and stay untouched.
// No lighting/economy/Firebase behaviour change. Public
// V0.08 untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2759',
  Number(GAME_VERSION.replace('V3.', '')) >= 2759, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32759-v3436-night-band-test.ts'"));
const legacy = readFileSync('tests/v3436-night-palace-offices-test.ts', 'utf8');
ok('legacy no longer demands stale bright-night ranges',
  !/envIntensity >= 0\.5/.test(legacy) &&
  !/exposure >= 0\.95/.test(legacy) &&
  !/sunIntensity >= 0\.5/.test(legacy) &&
  !/hemiIntensity >= 0\.45/.test(legacy));
ok('legacy measures later darker-night intersection band',
  /envIntensity >= 0\.25 && sky\.envIntensity <= 0\.45/.test(legacy) &&
  /exposure >= 0\.82 && sky\.exposure <= 0\.9/.test(legacy) &&
  /sunIntensity >= 0\.25 && sky\.sunIntensity <= 0\.38/.test(legacy) &&
  /hemiIntensity >= 0\.22 && sky\.hemiIntensity <= 0\.34/.test(legacy));

for (const [label, s] of [
  ['19:44', evaluateSkyState(19 * 3600 + 44 * 60)],
  ['20:09', evaluateSkyState(20 * 3600 + 9 * 60)],
  ['04:18', evaluateSkyState(4 * 3600 + 18 * 60)],
] as const) {
  ok(`${label} full night, lamps full, stars on`,
    s.darkness === 1 && s.isNight && s.lampGlow === 1 && s.starOpacity > 0.5);
  ok(`${label} sun/hemi/exposure/env inside later band`,
    s.sunIntensity >= 0.25 && s.sunIntensity <= 0.38 &&
    s.hemiIntensity >= 0.22 && s.hemiIntensity <= 0.34 &&
    s.exposure >= 0.82 && s.exposure <= 0.9 &&
    s.envIntensity >= 0.25 && s.envIntensity <= 0.45,
    `${s.sunIntensity}/${s.hemiIntensity}/${s.exposure}/${s.envIntensity}`);
}
const noon = evaluateSkyState(12 * 3600);
ok('noon anchor untouched, lamps off',
  noon.darkness === 0 && noon.lampGlow === 0 && noon.envIntensity > 0.7);
const dawn = evaluateSkyState(5.75 * 3600);
const dusk = evaluateSkyState(18.25 * 3600);
ok('sunrise palette differs from sunset',
  dawn.fogColorHex !== dusk.fogColorHex ||
  Math.abs(dawn.sunIntensity - dusk.sunIntensity) > 0.001 ||
  Math.abs(dawn.exposure - dusk.exposure) > 0.001,
  `${dawn.fogColorHex}/${dusk.fogColorHex}`);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
let bandStable = true;
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
  const s = evaluateSkyState(20 * 3600 + i * 60);
  if (!(s.sunIntensity >= 0.25 && s.sunIntensity <= 0.38 && s.lampGlow === 1)) bandStable = false;
}
ok('60 ticks bounded, night band stable',
  sim.satisfaction >= 0 && sim.satisfaction <= 100 && bandStable);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
