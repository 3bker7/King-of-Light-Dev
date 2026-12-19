// V3.1252 — owner: «ضوء اليل عامل زي فاتح» (night light reads
// switched-on bright). Night floors from V3.1058 kept the scene
// readable but washed; deepen night while lamp glow stays full
// so pools pop against real darkness. Noon anchor untouched.
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const at = (h: number, m = 0) => evaluateSkyState(h * 3600 + m * 60);
const night = at(21, 7), noon = at(12), dusk = at(18, 26), dawn = at(5, 30);

// Composite night brightness proxy vs the old floors
// (sun .55, hemi .48, exposure .97, terrain tint .38).
const proxy = (s: typeof night) =>
  s.exposure * (s.sunIntensity + s.hemiIntensity) * s.terrainTint;
const oldProxy = 0.97 * (0.55 + 0.48) * 0.38;
ok('night at least 45% darker than old floors', proxy(night) < oldProxy * 0.55,
  `${proxy(night).toFixed(3)} vs old ${oldProxy.toFixed(3)}`);
ok('night moonlight floor deepened', night.sunIntensity <= 0.38, String(night.sunIntensity));
ok('night hemi deepened', night.hemiIntensity <= 0.34, String(night.hemiIntensity));
ok('night exposure deepened', night.exposure <= 0.9, String(night.exposure));
ok('terrain tint deepened', night.terrainTint <= 0.3, String(night.terrainTint));
ok('bodies tint deepened', night.basicTint <= 0.37, String(night.basicTint));
// Still readable, not black; lamps at full glow against darkness.
ok('night not black', night.terrainTint >= 0.2 && night.basicTint >= 0.26 && night.sunIntensity >= 0.25);
ok('lamps full glow at night', night.lampGlow === 1);
ok('dusk lamps still ramping', dusk.lampGlow > 0.5 && dusk.lampGlow < 0.85, String(dusk.lampGlow));
// Noon and transitions untouched/monotonic.
ok('noon anchor kept', Math.abs(noon.sunIntensity - 2.55) < 0.01 && noon.terrainTint === 1 && Math.abs(noon.exposure - 1.08) < 0.01);
ok('dusk between noon and night', proxy(dusk) < proxy(noon) && proxy(dusk) > proxy(night));
ok('dawn between night and noon', proxy(dawn) > proxy(night) && proxy(dawn) < proxy(noon));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1252, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31252 ok ${pass}/${pass}`);
if (fail) process.exit(1);
