// V3.2758 — building-design night band truth (dev only).
// Proven at head V3.2757 (99ab2f0c): legacy building-design
// failed at its first night assert, demanding at 00:04 sun
// 0.5..0.8 / hemi 0.45..0.7 / exposure 0.95..1.05 / env
// 0.5..0.6 — the stale bright-night ranges. Later deliberate
// law deepened the night: V3.1058 visibility ranges (sun
// 0.25..0.45, hemi 0.22..0.4, exposure 0.82..0.95, env
// 0.25..0.45) and V3.1252 owner «ضوء اليل عامل زي فاتح» caps
// (sun <= 0.38, hemi <= 0.34, exposure <= 0.9, readable floor
// sun >= 0.25, lamps full); V3.2756 fixed the intersection
// band. Live full night (21:00, 02:30, 00:04): sun 0.34, hemi
// 0.30, exposure 0.88, env 0.34, darkness 1, lampGlow 1,
// terrain/basic tints above readability floors, noon anchor
// untouched — no player defect; raising light back to the
// stale ranges would re-break the owner's darker night.
// Second hidden failure behind the first: night fog assert
// demanded red channel >= 0x28, while the deliberate V1.4
// owner-phone night fog palette is 0x272c33 (red 0x27, green
// 0x2c, blue 0x33 — dark, near-neutral, not near-black, blue
// dominance small). Healed to min-channel >= 0x27, which
// covers every channel instead of red alone.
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

ok('version at least V3.2758',
  Number(GAME_VERSION.replace('V3.', '')) >= 2758, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32758-building-design-night-band-test.ts'"));
const legacy = readFileSync('tests/building-design-test.ts', 'utf8');
ok('legacy no longer demands stale bright-night ranges',
  !/sunIntensity >= 0\.5/.test(legacy) &&
  !/hemiIntensity >= 0\.45/.test(legacy) &&
  !/exposure >= 0\.95/.test(legacy) &&
  !/envIntensity >= 0\.5/.test(legacy));
ok('legacy measures later darker-night intersection band',
  /sunIntensity >= 0\.25 && night\.sunIntensity <= 0\.38/.test(legacy) &&
  /hemiIntensity >= 0\.22 && night\.hemiIntensity <= 0\.34/.test(legacy) &&
  /exposure >= 0\.82 && night\.exposure <= 0\.9/.test(legacy) &&
  /envIntensity >= 0\.25 && night\.envIntensity <= 0\.45/.test(legacy));

// Runtime truth at 21:00, 02:30 and legacy probe 00:04.
for (const [label, s] of [
  ['21:00', evaluateSkyState(21 * 3600)],
  ['02:30', evaluateSkyState(2.5 * 3600)],
  ['00:04', evaluateSkyState(4 * 60)],
] as const) {
  ok(`${label} full night, lamps full, no masked daylight`,
    s.darkness === 1 && s.lampGlow === 1 && s.phase === 'night');
  ok(`${label} moonlight/hemi/exposure/env inside later band`,
    s.sunIntensity >= 0.25 && s.sunIntensity <= 0.38 &&
    s.hemiIntensity >= 0.22 && s.hemiIntensity <= 0.34 &&
    s.exposure >= 0.82 && s.exposure <= 0.9 &&
    s.envIntensity >= 0.25 && s.envIntensity <= 0.45,
    `${s.sunIntensity}/${s.hemiIntensity}/${s.exposure}/${s.envIntensity}`);
  const r = (s.fogColorHex >> 16) & 0xff;
  const g = (s.fogColorHex >> 8) & 0xff;
  const b = s.fogColorHex & 0xff;
  ok(`${label} fog dark near-neutral, not near-black`,
    Math.min(r, g, b) >= 0x27 && b - r <= 40,
    s.fogColorHex.toString(16));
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
