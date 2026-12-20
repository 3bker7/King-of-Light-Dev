// V3.1383 — the monthly advisor summary's justice-stop line is
// high severity ("عدالة موقِفة — أصلحها أولًا") but carried no
// action: arrears-driven it named unpaid wages buttonless while
// the arrears line opens the bank, and seat-capture-driven it
// never took the player to the capturing owner's place, against
// احمد's order that advice takes us to the place.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1383, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31383-advisor-justice-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);

const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const justice = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('عدالة موقِفة'));

// Arrears-driven stop: opens the bank, same place as arrears line.
const arrearsLine: any = justice(monthly({ arrears: 120 }));
ok('justice named for arrears', !!arrearsLine);
ok('justice arrears opens bank',
  arrearsLine?.action?.type === 'open_bank',
  JSON.stringify(arrearsLine?.action));

// Seat capture only: one private owner holds every productive
// slot; the line focuses that owner's own cube.
const captured = s.cubes.map((c: any, i: number) => i < 3
  ? { ...c, privateOwnerId: 7, themeId: 'shop', secondThemeId: null, degraded: false }
  : { ...c, privateOwnerId: null });
const captureLine: any = justice(monthly({ cubes: captured }));
ok('justice named for seat capture', !!captureLine,
  JSON.stringify(monthly({ cubes: captured }).map((l: any) => l.textAr)));
ok('justice capture focuses owner place',
  captureLine?.action?.type === 'focus_cube' &&
    captured.slice(0, 3).some((c: any) => c.id === captureLine.action.cubeId),
  JSON.stringify(captureLine?.action));

// Both signals: arrears remedy first (bank), never buttonless.
const bothLine: any = justice(monthly({ arrears: 120, cubes: captured }));
ok('justice both opens bank',
  bothLine?.action?.type === 'open_bank',
  JSON.stringify(bothLine?.action));

// Clean kingdom: quiet.
ok('quiet when just', !justice(monthly()));

for (const line of [arrearsLine, captureLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('justice line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31383 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
