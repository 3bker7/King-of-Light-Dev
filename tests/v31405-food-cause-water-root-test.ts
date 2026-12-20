// V3.1405 — a food cause that says «ابنِ بئرًا» (or names the
// stopped well) recorded the producer as its root, so the
// advisor button armed another farm instead of the well the
// words named. The root must be the well: arm a well when
// none stands, focus the stopped well when one stands.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1405, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31405-food-cause-water-root-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const cube = (patch: Partial<Cube>): Cube => ({
  id: 0, row: 0, col: 0, owner: 'player', themeId: null,
  secondThemeId: null, naturalFeature: null, degraded: false,
  privateOwnerId: null, builtAt: 1, secondBuiltAt: 1, ...patch,
} as Cube);
const farm = cube({ id: 10, themeId: 'farm' as ThemeId, shortage: 'no_water' } as Partial<Cube>);
const staffed = new Set([makeSlotKey(10, 0)]);
const cause = (cubes: Cube[]) => explainFoodShortage({
  good: 'crops', cubes, warehouse: { ...s.warehouse, crops: 0 },
  chains: s.chains, posList: [], staffedSlots: staffed,
});

const noWell = cause([farm]);
ok('no well says build a well', noWell.sentenceAr.includes('ابنِ بئرًا'), noWell.sentenceAr);
ok('no well root is the well', noWell.rootThemeId === 'well', String(noWell.rootThemeId));

const stoppedWell = cause([farm, cube({ id: 20, themeId: 'well' as ThemeId, degraded: true })]);
ok('stopped well named', stoppedWell.sentenceAr.includes('البئر واقف صيانة'), stoppedWell.sentenceAr);
ok('stopped well root is the well', stoppedWell.rootThemeId === 'well', String(stoppedWell.rootThemeId));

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

const armLine: any = monthly([farm], noWell)
  .find((l: any) => l.textAr === noWell.sentenceAr);
ok('advisor arms a well, not a farm',
  armLine?.action?.type === 'arm_theme' && armLine?.action?.themeId === 'well',
  JSON.stringify(armLine?.action));

const focusLine: any = monthly(
  [farm, cube({ id: 20, themeId: 'well' as ThemeId, degraded: true })],
  stoppedWell,
).find((l: any) => l.textAr === stoppedWell.sentenceAr);
ok('advisor focuses the stopped well',
  focusLine?.action?.type === 'focus_cube' && focusLine?.action?.cubeId === 20,
  JSON.stringify(focusLine?.action));

for (const part of noWell.sentenceAr.split('\n')) {
  ok('line under 12 words', part.split(/\s+/).filter(Boolean).length < 12, part);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31405 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
