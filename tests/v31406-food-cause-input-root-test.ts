// V3.1406 — a food cause for a producer stopped on a missing
// input printed the raw English shortage code on the player's
// face («مدخلاته (no_crops)») and recorded the producer itself
// as root, so the advisor button armed another pasture instead
// of the farm whose crops the pasture is waiting for. The cause
// must name the missing input in Arabic and root at its
// producer: arm it when none stands, focus it when stopped.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { explainFoodShortage } from '../src/game/foodChannel';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1406, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31406-food-cause-input-root-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const cube = (patch: Partial<Cube>): Cube => ({
  id: 0, row: 0, col: 0, owner: 'player', themeId: null,
  secondThemeId: null, naturalFeature: null, degraded: false,
  privateOwnerId: null, builtAt: 1, secondBuiltAt: 1, ...patch,
} as Cube);
const pasture = cube({ id: 10, themeId: 'pasture' as ThemeId, shortage: 'no_crops' } as Partial<Cube>);
const staffed = new Set([makeSlotKey(10, 0)]);
const cause = (cubes: Cube[]) => explainFoodShortage({
  good: 'lamb', cubes, warehouse: { ...s.warehouse, lamb: 0 },
  chains: s.chains, posList: [], staffedSlots: staffed,
});

const noFarm = cause([pasture]);
ok('no raw English code on the face', !/[a-z_]/.test(noFarm.sentenceAr), noFarm.sentenceAr);
ok('missing crops named in Arabic', noFarm.sentenceAr.includes('خضروات'), noFarm.sentenceAr);
ok('root is the farm, not the pasture', noFarm.rootThemeId === 'farm', String(noFarm.rootThemeId));

const stoppedFarmCube = cube({ id: 20, themeId: 'farm' as ThemeId, degraded: true });
const stoppedFarm = cause([pasture, stoppedFarmCube]);
ok('stopped farm named, not build advice',
  stoppedFarm.sentenceAr.includes('واقفة صيانة'), stoppedFarm.sentenceAr);
ok('stopped farm root is the farm', stoppedFarm.rootThemeId === 'farm', String(stoppedFarm.rootThemeId));

// Bakery stopped on flour (no chain status to walk): same law.
const bakery = cube({ id: 10, themeId: 'bakery' as ThemeId, shortage: 'no_flour' } as Partial<Cube>);
const flourCause = explainFoodShortage({
  good: 'bread', cubes: [bakery],
  warehouse: { ...s.warehouse, bread: 0 },
  posList: [], staffedSlots: staffed,
});
ok('flour named in Arabic, no raw code',
  flourCause.sentenceAr.includes('دقيق') && !/[a-z_]/.test(flourCause.sentenceAr),
  flourCause.sentenceAr);
ok('flour root is the mill', flourCause.rootThemeId === 'mill', String(flourCause.rootThemeId));

const monthly = (cubes: Cube[], c: ReturnType<typeof cause>) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: {
      unmetFood: 2,
      foodShortageCauses: [c.sentenceAr],
      foodShortageCauseRoots: [c.rootThemeId],
    },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
    provinces: [], provinceEvents: [],
  } as never).lines;

const armLine: any = monthly([pasture], noFarm)
  .find((l: any) => l.textAr === noFarm.sentenceAr);
ok('advisor arms a farm, not a pasture',
  armLine?.action?.type === 'arm_theme' && armLine?.action?.themeId === 'farm',
  JSON.stringify(armLine?.action));

const focusLine: any = monthly([pasture, stoppedFarmCube], stoppedFarm)
  .find((l: any) => l.textAr === stoppedFarm.sentenceAr);
ok('advisor focuses the stopped farm',
  focusLine?.action?.type === 'focus_cube' && focusLine?.action?.cubeId === 20,
  JSON.stringify(focusLine?.action));

for (const part of [...noFarm.sentenceAr.split('\n'), ...stoppedFarm.sentenceAr.split('\n'), ...flourCause.sentenceAr.split('\n')]) {
  ok('line under 12 words', part.split(/\s+/).filter(Boolean).length < 12, part);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31406 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
