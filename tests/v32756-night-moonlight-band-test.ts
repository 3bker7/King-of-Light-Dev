// V3.2756 — night moonlight band truth (dev only).
// Proven at head V3.2755 (de203600): legacy
// night-building-visibility failed 'moonlight natural, not
// daylight' demanding sun 0.5..0.8 / hemi 0.45..0.7 /
// exposure 0.95..1.05 / env 0.5..0.6 at 02:30, while later
// deliberate law deepened the night: V3.1058 visibility ranges
// (sun 0.25..0.45, hemi 0.22..0.4, exposure 0.82..0.95,
// env 0.25..0.45) and V3.1252 owner «ضوء اليل عامل زي فاتح»
// caps (sun <= 0.38, hemi <= 0.34, exposure <= 0.9, readable
// floors sun >= 0.25 / terrain >= 0.2 / bodies >= 0.26, lamps
// full). Live 02:30: sun 0.34, hemi 0.30, exposure 0.88,
// env 0.34 — inside the later band, buildings readable, lamps
// full, noon anchor untouched. No player defect; the legacy
// ranges predate the darker-night law and are healed to the
// intersection band, keeping every readability floor. Raising
// the floors back would re-break the owner's darker night.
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

ok('version at least V3.2756',
  Number(GAME_VERSION.replace('V3.', '')) >= 2756, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32756-night-moonlight-band-test.ts'"));
const legacy = readFileSync('tests/night-building-visibility-test.ts', 'utf8');
ok('legacy no longer demands stale bright-night ranges',
  !/sunIntensity >= 0\.5/.test(legacy) &&
  !/hemiIntensity >= 0\.45/.test(legacy) &&
  !/exposure >= 0\.95/.test(legacy) &&
  !/envIntensity >= 0\.5/.test(legacy));
ok('legacy measures later darker-night band',
  /sunIntensity >= 0\.25 && night\.sunIntensity <= 0\.38/.test(legacy) &&
  /hemiIntensity >= 0\.22 && night\.hemiIntensity <= 0\.34/.test(legacy) &&
  /exposure >= 0\.82 && night\.exposure <= 0\.9/.test(legacy) &&
  /envIntensity >= 0\.25 && night\.envIntensity <= 0\.45/.test(legacy));

// Runtime truth at the legacy probe time and at 21:00.
for (const [label, s] of [
  ['02:30', evaluateSkyState(2.5 * 3600)],
  ['21:00', evaluateSkyState(21 * 3600)],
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
ok('noon anchor untouched',
  Math.abs(noon.sunIntensity - 2.55) < 0.01 &&
  Math.abs(noon.exposure - 1.08) < 0.01 && noon.lampGlow === 0);

// 60-tick simulation: bounded satisfaction, night band stable
// across the same minute of sky steps.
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
