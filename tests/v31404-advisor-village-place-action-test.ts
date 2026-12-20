// V3.1404 — advisor lines that name a joined village or a
// formed province carried no action, while the defected-village
// line already takes the player to its place (V3.1382). احمد's
// order: advice takes us to the place. Monthly joined/formed
// and daily joined lines now focus the village/province center.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import {
  computeAdvisorBriefing,
  computeDailyBriefing,
} from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1404, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31404-advisor-village-place-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);

const monthly = (events: any[]) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
    provinces: [], provinceEvents: events,
  } as never).lines;

const joined: any = monthly([
  { id: 'e1', month: 3, kind: 'village_joined', centerCubeId: 40, labelAr: 'قرية' },
]).find((l: any) => l.textAr.includes('انضمت قرية'));
ok('monthly joined named', !!joined);
ok('monthly joined takes player to village place',
  joined?.action?.type === 'focus_cube' && joined?.action?.cubeId === 40,
  JSON.stringify(joined?.action));

const formed: any = monthly([
  { id: 'e2', month: 3, kind: 'province_formed', centerCubeId: 77, labelAr: 'ولاية' },
]).find((l: any) => l.textAr.includes('تشكلت ولاية'));
ok('monthly province named', !!formed);
ok('monthly province takes player to its center',
  formed?.action?.type === 'focus_cube' && formed?.action?.cubeId === 77,
  JSON.stringify(formed?.action));

// Quiet without events / old month.
ok('quiet without events',
  !monthly([]).some((l: any) => l.textAr.includes('انضمت قرية')));
ok('quiet for old month',
  !monthly([
    { id: 'e3', month: 2, kind: 'village_joined', centerCubeId: 40, labelAr: 'قرية' },
  ]).some((l: any) => l.textAr.includes('انضمت قرية')));

const daily = (villagesJoined: any[]) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: s.gold,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined,
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: s.totalMonths, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: 0, treasurySilver: 0,
    palaceSilver: 0, lastMonthStats: { unmetFood: 0 },
  } as never);

const dailyJoined: any = daily([{ id: 55, name: 'قرية النور' }])
  .events.find((l: any) => l.textAr.includes('انضمت قرية'));
ok('daily joined named', !!dailyJoined);
ok('daily joined takes player to village place',
  dailyJoined?.action?.type === 'focus_cube' &&
    dailyJoined?.action?.cubeId === 55,
  JSON.stringify(dailyJoined?.action));
ok('daily quiet without joined',
  !daily([]).events.some((l: any) => l.textAr.includes('انضمت قرية')));

for (const line of [joined, formed, dailyJoined]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31404 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
