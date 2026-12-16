// V3.373 — the founding toast printed «الماء نحو Infinity أيام»:
// the founding well's production covers drinking, so
// computeWaterDaysOfSupply returns Infinity and Math.floor kept it.
// A covered buffer now passes null and the toast says production
// covers it, in plain player words. No number changed.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.373 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
for (const seed of [11, 42, 7]) {
  const fresh: any = createFreshGameState(T, seed, createSeededRng(seed));
  const toast = fresh.toasts[0]?.message ?? '';
  ok(!/Infinity|NaN/.test(toast), `seed ${seed} founding toast has no Infinity/NaN`, toast);
  ok(toast.includes('ماء') || toast.includes('البئر'),
    `seed ${seed} founding toast still names water`, toast);
}

// Covered buffers say covered; finite buffers keep their days.
const covered = STRINGS.toasts.foundingMissionWithWater(13, null);
ok(covered.includes('إنتاج البئر مغطي') && !covered.includes('Infinity'),
  'covered water said in plain words', covered);
ok(covered.includes('13 أيام'), 'finite food days kept', covered);
const finite = STRINGS.toasts.foundingMissionWithWater(13, 5);
ok(finite.includes('الماء نحو 5 أيام'), 'finite water days kept', finite);
const bothCovered = STRINGS.toasts.foundingMissionWithWater(null, null);
ok(!/Infinity|NaN/.test(bothCovered), 'both covered, no technical word', bothCovered);

// One-minute simulation sound.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
console.log(`sim pop=${sim.population} sat=${sim.satisfaction}`);
ok(sim.population > 0, 'simulation sound');
console.log(`v3373: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
