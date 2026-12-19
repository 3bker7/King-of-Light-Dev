// V3.1354 — V3.1352 taught the advisor summaries that stored
// water with no standing well reaches nobody, but the
// day-rollover water-shortage toast still gated on days of
// supply alone. 5000 stored units and no well read ~59 days,
// so no toast fired while thirst scored zero and families
// left. The rollover now names the locked water itself.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1354, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31354-locked-water-toast-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const midnight = { secondsOfDay: 86_390, totalGameSeconds: 57_590 };
// Quiet rollover: fed citizens, objectives done, level settled —
// otherwise the 3-toast cap evicts the warning before it is read.
const quiet = {
  citizens: base.citizens.map((c: any) => ({ ...c, foodPantry: { bread: 5 } })),
  objectives: base.objectives.map((o: any) => ({ ...o, completed: true })),
  lastFoodGuideDays: 0, level: 2,
  level2UnlockedNotice: true, level2CompletedNotice: true,
  level2CompletedShown: true,
};
const toastTexts = (s: any): string[] =>
  gameReducer(s, { type: 'TICK' }).toasts.map((t: any) => t.message ?? '');

// Founding well (cube 142) degraded = stopped: stored water
// is locked however many days the arithmetic claims.
const stoppedWell = base.cubes.map((c: any) =>
  c.themeId === 'well' || c.secondThemeId === 'well'
    ? { ...c, degraded: true } : c);
const locked: any = {
  ...base, ...quiet, cubes: stoppedWell, toasts: [], clock: midnight,
  warehouse: { ...base.warehouse, water: 5000 },
};
ok('locked water named at rollover',
  toastTexts(locked).some((t) => t.includes('الماء المخزن ما يوصلش')),
  JSON.stringify(toastTexts(locked)));
ok('locked toast under 12 words a line',
  toastTexts(locked)
    .filter((t) => t.includes('الماء المخزن ما يوصلش'))
    .every((t) => t.split('\n').every((l) => l.trim().split(/\s+/).length < 12)));

// Working well + plenty stored: no water toast at all.
const plenty: any = {
  ...base, ...quiet, toasts: [], clock: midnight,
  warehouse: { ...base.warehouse, water: 5000 },
};
ok('working well, plenty: silent',
  !toastTexts(plenty).some((t) => t.includes('بئر') || t.includes('الماء')),
  JSON.stringify(toastTexts(plenty)));

// Working well but nearly dry: the old shortage warning stays.
const dry: any = {
  ...base, ...quiet, toasts: [], clock: midnight, population: 1000,
  warehouse: { ...base.warehouse, water: 10 },
};
ok('working well, dry: shortage warning',
  toastTexts(dry).some((t) => t.includes('يكفي أقل من يوم')),
  JSON.stringify(toastTexts(dry)));

// Empty at midnight but families arrive at rollover: the
// newcomers thirst too, so the locked water is still named.
const empty: any = { ...locked, population: 0, citizens: [] };
ok('arrivals still warned',
  toastTexts(empty).some((t) => t.includes('الماء المخزن ما يوصلش')),
  JSON.stringify(toastTexts(empty)));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31354 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
