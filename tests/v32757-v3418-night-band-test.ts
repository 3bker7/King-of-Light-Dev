// V3.2757 — v3418 night band truth (dev only).
// Proven at head V3.2756 (29bc5f05): legacy
// v3418-lighting-lamps-grammar failed 7/8 on its sole night
// assert, demanding sun 0.5..0.8 at 04:18, while later
// deliberate law deepened the night: V3.1058 visibility ranges
// (sun 0.25..0.45, hemi 0.22..0.4, exposure 0.82..0.95,
// env 0.25..0.45) and V3.1252 owner «ضوء اليل عامل زي فاتح»
// caps (sun <= 0.38, hemi <= 0.34, exposure <= 0.9, readable
// floor sun >= 0.25, lamps full); V3.2756 fixed the
// intersection band (sun 0.25..0.38, hemi 0.22..0.34,
// exposure 0.82..0.9, env 0.25..0.45). Live full night:
// sun 0.34, hemi 0.30, exposure 0.88, env 0.34, darkness 1,
// lampGlow 1 — inside the later band, lamps full, noon anchor
// untouched. No player defect; the legacy range predates the
// darker-night law and is healed to the intersection band,
// keeping darkness/lamp/readability floors. Raising sun back
// to >= 0.5 would re-break the owner's darker night.
// No lighting/economy/Firebase behaviour change. Public V0.08
// untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2757',
  Number(GAME_VERSION.replace('V3.', '')) >= 2757, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32757-v3418-night-band-test.ts'"));
const legacy = readFileSync('tests/v3418-lighting-lamps-grammar-test.ts', 'utf8');
ok('legacy no longer demands stale bright-night sun range',
  !/sunIntensity>=0\.5/.test(legacy));
ok('legacy measures later darker-night band',
  /sunIntensity>=0\.25&&night\.sunIntensity<=0\.38/.test(legacy));

// Runtime truth at 21:00 and 02:30 (and legacy probe 04:18).
for (const [label, s] of [
  ['21:00', evaluateSkyState(21 * 3600)],
  ['02:30', evaluateSkyState(2.5 * 3600)],
  ['04:18', evaluateSkyState(4 * 3600 + 18 * 60)],
] as const) {
  ok(`${label} full night, lamps full, no masked daylight`,
    s.darkness === 1 && s.lampGlow === 1 && s.phase === 'night');
  ok(`${label} moonlight inside later band`,
    s.sunIntensity >= 0.25 && s.sunIntensity <= 0.38, String(s.sunIntensity));
  ok(`${label} hemi/exposure/env inside later band`,
    s.hemiIntensity >= 0.22 && s.hemiIntensity <= 0.34 &&
    s.exposure >= 0.82 && s.exposure <= 0.9 &&
    s.envIntensity >= 0.25 && s.envIntensity <= 0.45,
    `${s.hemiIntensity}/${s.exposure}/${s.envIntensity}`);
  ok(`${label} readable, not black`,
    s.terrainTint >= 0.2 && s.basicTint >= 0.26);
}
const noon = evaluateSkyState(12 * 3600);
ok('noon anchor untouched, lamps off',
  Math.abs(noon.sunIntensity - 2.55) < 0.01 &&
  Math.abs(noon.exposure - 1.08) < 0.01 &&
  noon.darkness === 0 && noon.lampGlow === 0);

// 60-tick simulation: bounded satisfaction, night band stable.
let sim: any = createFreshGameState(7);
const t0 = Date.now();
let bandStable = true;
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
  const s = evaluateSkyState(2.5 * 3600 + i * 60);
  if (!(s.sunIntensity >= 0.25 && s.sunIntensity <= 0.38)) bandStable = false;
}
ok('60 ticks bounded, night band stable',
  sim.satisfaction >= 0 && sim.satisfaction <= 100 && bandStable);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
