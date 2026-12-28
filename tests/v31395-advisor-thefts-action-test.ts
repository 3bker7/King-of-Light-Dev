// V3.1395 — the monthly advisor summary's caught-thefts line
// was medium severity with no button at all: it named hungry,
// desperate thieves and took the player nowhere, against احمد's
// order that the advisor takes us to the place. A maintenance-
// stopped farm is opened, not replaced; otherwise the farm build
// that grows more food is armed, the same hunger remedy the
// food lines offer. No thefts stays silent as before.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1395, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31395-advisor-thefts-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));

const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { theftsCaught: 4 },
    citizens: s.citizens.map((c: any) => ({ ...c, wealth: 500, birthMonth: 24 - 10 })),
    totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: emptyCubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 5000, population: 10, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 3,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const theftLine = (lines: any[]) =>
  lines.find((l: any) =>
    l.textAr.includes('سرقات الشهر الماضي') ||
    l.textAr.includes('مزرعة واقفة صيانة'));

// No farm standing: arm the farm that grows more food.
const missing: any = theftLine(monthly());
ok('thefts line named', !!missing,
  JSON.stringify(monthly().map((l: any) => l.textAr)));
ok('missing farm arms farm',
  missing?.action?.type === 'arm_theme' &&
    missing.action.themeId === 'farm',
  JSON.stringify(missing?.action));

// Stopped farm (second half): named and opened, not replaced.
const stopped = emptyCubes.map((c: any, i: number) =>
  i === 5 ? { ...c, owner: 'player', secondThemeId: 'farm', degraded: true }
  : c);
const stoppedLine: any = theftLine(monthly({ cubes: stopped }));
ok('stopped farm named',
  !!stoppedLine?.textAr.includes('مزرعة واقفة صيانة'),
  stoppedLine?.textAr);
ok('stopped farm focused',
  stoppedLine?.action?.type === 'focus_cube' &&
    stoppedLine.action.cubeId === stopped[5].id,
  JSON.stringify(stoppedLine?.action));

// No thefts: silent as before.
ok('no thefts silent',
  !theftLine(monthly({ lastMonthStats: { theftsCaught: 0 } })));

for (const line of [missing, stoppedLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('thefts line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31395 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
