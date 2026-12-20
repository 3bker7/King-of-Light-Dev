// V3.1392 — the monthly advisor summary's tool lines always
// armed a NEW blacksmith/workshop when tool repairs or
// consumables went unmet, even beside a maintenance-stopped
// blacksmith/workshop ready to serve again once its upkeep is
// paid — against the stopped-building law the rest of the
// advisor follows (open the stopped one, never replace it).
// The lines now name and open the stopped building (either
// half); with none stopped they arm the build as before, and
// with nothing unmet they stay silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1392, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31392-advisor-tools-stopped-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));

const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0, toolRepairsUnmet: 2, toolConsumablesUnmet: 3 },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: emptyCubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: { ...s.warehouse, tools: 0 }, pendingArrivals: 0, playerLevel: 3,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const repairLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('صيانة عدّة'));
const consumableLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('عدّة ناقصة') &&
    !l.textAr.includes('صيانة عدّة'));

// Nothing standing: arm the builds, as before.
const missingRepair: any = repairLine(monthly());
const missingConsumable: any = consumableLine(monthly());
ok('repair line named', !!missingRepair,
  JSON.stringify(monthly().map((l: any) => l.textAr)));
ok('consumable line named', !!missingConsumable);
ok('missing blacksmith armed',
  missingRepair?.action?.type === 'arm_theme' &&
    missingRepair.action.themeId === 'blacksmith',
  JSON.stringify(missingRepair?.action));
ok('missing workshop armed',
  missingConsumable?.action?.type === 'arm_theme' &&
    missingConsumable.action.themeId === 'workshop',
  JSON.stringify(missingConsumable?.action));

// Stopped blacksmith (second half) and stopped workshop (first
// half): named and opened, never replaced beside themselves.
const stopped = emptyCubes.map((c: any, i: number) =>
  i === 5 ? { ...c, owner: 'player', secondThemeId: 'blacksmith', degraded: true }
  : i === 7 ? { ...c, owner: 'player', themeId: 'workshop', degraded: true }
  : c);
const stoppedRepair: any = repairLine(monthly({ cubes: stopped }));
const stoppedConsumable: any = consumableLine(monthly({ cubes: stopped }));
ok('stopped blacksmith named',
  !!stoppedRepair?.textAr.includes('واقف صيانة'), stoppedRepair?.textAr);
ok('stopped blacksmith focused',
  stoppedRepair?.action?.type === 'focus_cube' &&
    stoppedRepair.action.cubeId === stopped[5].id,
  JSON.stringify(stoppedRepair?.action));
ok('stopped workshop named',
  !!stoppedConsumable?.textAr.includes('واقفة صيانة'), stoppedConsumable?.textAr);
ok('stopped workshop focused',
  stoppedConsumable?.action?.type === 'focus_cube' &&
    stoppedConsumable.action.cubeId === stopped[7].id,
  JSON.stringify(stoppedConsumable?.action));

// Nothing unmet: silent as before, stopped buildings or not.
const quiet = monthly({
  cubes: stopped,
  lastMonthStats: { unmetFood: 0, toolRepairsUnmet: 0, toolConsumablesUnmet: 0 },
});
ok('nothing unmet repair silent', !repairLine(quiet));
ok('nothing unmet consumable silent', !consumableLine(quiet));

for (const line of [missingRepair, missingConsumable, stoppedRepair, stoppedConsumable]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('tool line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31392 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
