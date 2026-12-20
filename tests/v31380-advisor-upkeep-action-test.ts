// V3.1380 — the upkeep lines in the monthly and daily advisor
// summaries warn high/medium with no action, while the palace
// card itself shows the upkeep forecast. Advice must take the
// player to the place; both summaries now focus the palace
// (either half), falling back to the kingdom card.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing, computeDailyBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1380, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31380-advisor-upkeep-action-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const palace = s.cubes.find((c: any) =>
  c.themeId === 'palace' || c.secondThemeId === 'palace');
ok('fresh kingdom has a palace', !!palace);

const monthly = (gold: number, stats: any, cubes: any[] = s.cubes) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: stats,
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes,
    prices: createInitialPrices(), gold,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
  } as never).lines;
const daily = (gold: number, cubes: any[] = s.cubes) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold,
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
  } as never).guidance;

const upkeepLine = (lines: any[], needle: string) =>
  lines.find((l: any) => l.textAr.includes(needle));

// Upcoming upkeep beyond everything available: monthly + daily.
const mUp: any = upkeepLine(monthly(0, { unmetFood: 0 }), 'صيانة قادمة');
ok('monthly upcoming upkeep named', !!mUp,
  JSON.stringify(monthly(0, { unmetFood: 0 }).map((l: any) => l.textAr)));
ok('monthly upcoming upkeep focuses palace',
  mUp?.action?.type === 'focus_cube' && mUp?.action?.cubeId === palace?.id,
  JSON.stringify(mUp?.action));
const dUp: any = upkeepLine(daily(0), 'صيانة قادمة');
ok('daily upcoming upkeep named', !!dUp,
  JSON.stringify(daily(0).map((l: any) => l.textAr)));
ok('daily upcoming upkeep focuses palace',
  dUp?.action?.type === 'focus_cube' && dUp?.action?.cubeId === palace?.id,
  JSON.stringify(dUp?.action));

// Last month's upkeep paid short (treasury now full): monthly.
const mShort: any = upkeepLine(
  monthly(100000, { unmetFood: 0, upkeepDue: 100, upkeepPaid: 40 }),
  'صيانة الشهر الماضي ناقصة');
ok('monthly short upkeep named', !!mShort);
ok('monthly short upkeep focuses palace',
  mShort?.action?.type === 'focus_cube' &&
    mShort?.action?.cubeId === palace?.id,
  JSON.stringify(mShort?.action));

// Palace in the second half is still the place.
const swapped = s.cubes.map((c: any) => c.id === palace.id
  ? { ...c, themeId: c.secondThemeId ?? 'house', secondThemeId: 'palace' }
  : c);
const mSwap: any = upkeepLine(monthly(0, { unmetFood: 0 }, swapped), 'صيانة قادمة');
ok('second-half palace focused',
  mSwap?.action?.type === 'focus_cube' && mSwap?.action?.cubeId === palace.id,
  JSON.stringify(mSwap?.action));

// No palace at all: honest kingdom-card fallback, never a dead line.
const noPalace = s.cubes.map((c: any) => c.id === palace.id
  ? { ...c, themeId: 'house', secondThemeId: null }
  : c);
const mNone: any = upkeepLine(monthly(0, { unmetFood: 0 }, noPalace), 'صيانة قادمة');
ok('no palace falls back to kingdom card',
  mNone?.action?.type === 'open_kingdom', JSON.stringify(mNone?.action));

// Affordable upkeep and fully paid last month: quiet.
ok('monthly quiet when upkeep affordable',
  !upkeepLine(monthly(100000, { unmetFood: 0, upkeepDue: 100, upkeepPaid: 100 }),
    'صيانة'));
ok('daily quiet when upkeep affordable',
  !upkeepLine(daily(100000), 'صيانة قادمة'));

for (const line of [mUp, dUp, mShort]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('upkeep line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31380 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
