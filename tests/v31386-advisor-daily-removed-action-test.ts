// V3.1386 — the daily advisor summary's removed-building line
// is medium severity («أُزيل X من المملكة») but carried no
// action, against احمد's order that advice takes us to the
// place. A buildable removed building now prepares rebuilding
// it; crown landmarks with no build-dock entry (palace) stay
// honestly buttonless, and a locked building is gated with
// its opening level instead of arming a build he cannot place.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1386, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31386-advisor-daily-removed-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null }));

const daily = (over: any = {}) =>
  computeDailyBriefing({
    day: 5,
    snapshot: {
      day: 5, gold: 1000, population: s.population,
      built: { farm: 2, clinic: 1, palace: 1 },
    },
    cubes: emptyCubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: 1000,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: 24, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: 0, palaceSilver: 0,
    treasurySilver: 0,
    lastMonthStats: s.lastMonthStats, playerLevel: 2,
    ...over,
  } as never).events;

const removed = (lines: any[], themeId: string) =>
  lines.find((l: any) => l.textAr.includes('أُزيل') &&
    (l.action?.themeId === themeId || themeId === 'any'));

// Two farms removed: medium line prepares rebuilding a farm.
const farmLine: any = removed(daily(), 'farm');
ok('removed farm named', !!farmLine,
  JSON.stringify(daily().map((l: any) => l.textAr)));
ok('removed farm medium', farmLine?.severity === 'medium',
  farmLine?.severity);
ok('removed farm prepares rebuild',
  farmLine?.action?.type === 'arm_theme' &&
    farmLine.action.themeId === 'farm',
  JSON.stringify(farmLine?.action));

// Clinic removed at level 2: prepares rebuilding the clinic.
const clinicLine: any = removed(daily(), 'clinic');
ok('removed clinic prepares rebuild',
  clinicLine?.action?.type === 'arm_theme' &&
    clinicLine.action.themeId === 'clinic',
  JSON.stringify(clinicLine));

// Clinic removed at level 1: locked honestly, never armed.
const lockedLines = daily({ playerLevel: 1 });
const lockedClinic: any = lockedLines.find((l: any) =>
  l.textAr.includes('أُزيل') && l.textAr.includes('تفتح في المستوى'));
ok('locked removed clinic names opening level', !!lockedClinic,
  JSON.stringify(lockedLines.map((l: any) => l.textAr)));
ok('locked removed clinic not armed',
  lockedClinic?.action?.type === 'none',
  JSON.stringify(lockedClinic?.action));

// Palace is a crown landmark with no build-dock entry: its
// removal line stays honestly buttonless, never a fake rebuild.
const palaceLine: any = daily().find((l: any) =>
  l.textAr.includes('أُزيل') && l.action?.type === 'none');
ok('removed palace buttonless', !!palaceLine,
  JSON.stringify(daily().map((l: any) => [l.textAr, l.action])));

// A building added today: positive info, still buttonless.
const addedLine: any = daily({
  snapshot: { day: 5, gold: 1000, population: s.population, built: {} },
  cubes: s.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', themeId: 'farm', secondThemeId: null }
    : { ...c, themeId: null, secondThemeId: null }),
}).find((l: any) => l.textAr.includes('أضفت'));
ok('added building positive no action',
  addedLine?.severity === 'positive' &&
    addedLine?.action?.type === 'none',
  JSON.stringify(addedLine));

// No change today: quiet.
ok('quiet without removal',
  !daily({
    snapshot: { day: 5, gold: 1000, population: s.population, built: {} },
    cubes: emptyCubes,
  }).some((l: any) => l.textAr.includes('أُزيل')));

for (const line of [farmLine, clinicLine, lockedClinic, palaceLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('removed line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31386 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
