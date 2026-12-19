// V3.1352 — V3.1324 taught the first step that stored water with
// no standing well reaches nobody (waterScore 0), but the monthly
// and daily advisor summaries still gated their water warning on
// days-of-supply alone: 5000 stored units and no well read as
// plenty and both summaries stayed silent about thirst. Both now
// name the locked water whatever the stored days say; a working
// well keeps the old low-days warning only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1352, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31352-advisor-locked-water-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const warehouse = { ...s.warehouse, water: 5000 };
const cubesFor = (well: 'none' | 'degraded' | 'working') =>
  s.cubes.map((c: any) =>
    c.themeId === 'well' || c.secondThemeId === 'well'
      ? well === 'none'
        ? { ...c, themeId: c.themeId === 'well' ? null : c.themeId,
            secondThemeId: c.secondThemeId === 'well' ? null : c.secondThemeId }
        : { ...c, degraded: well === 'degraded' }
      : c);

const monthly = (well: 'none' | 'degraded' | 'working', water = 5000) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens: s.citizens, totalMonths: 1, peoplesBank: s.peoplesBank,
    cubes: cubesFor(well), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: { ...warehouse, water },
  } as never);
const daily = (well: 'none' | 'degraded' | 'working', water = 5000) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: cubesFor(well), citizens: s.citizens,
    warehouse: { ...warehouse, water }, prices: s.prices, gold: s.gold,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: s.totalMonths, chains: s.chains,
    peoplesBank: s.peoplesBank, palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
  } as never);

const locked = 'الماء المخزن ما يوصلش للناس';
const mNone = monthly('none').lines.map((l: any) => l.textAr);
ok('monthly names locked water, no well', mNone.some((t: string) => t.includes(locked)),
  JSON.stringify(mNone));
const dNone = daily('none').missing.map((l: any) => l.textAr);
ok('daily names locked water, no well', dNone.some((t: string) => t.includes(locked)),
  JSON.stringify(dNone));
const mDeg = monthly('degraded').lines.map((l: any) => l.textAr);
ok('monthly names locked water, stopped well', mDeg.some((t: string) => t.includes(locked)),
  JSON.stringify(mDeg));
const dDeg = daily('degraded').missing.map((l: any) => l.textAr);
ok('daily names locked water, stopped well', dDeg.some((t: string) => t.includes(locked)),
  JSON.stringify(dDeg));

// Working well + plenty stored: no locked-water line anywhere.
const mWork = monthly('working').lines.map((l: any) => l.textAr);
ok('monthly quiet beside working well', !mWork.some((t: string) => t.includes(locked)));
const dWork = daily('working').missing.map((l: any) => l.textAr);
ok('daily quiet beside working well', !dWork.some((t: string) => t.includes(locked)));

// No well and almost no water keeps the urgent low-days line.
const mLow = monthly('none', 0).lines.map((l: any) => l.textAr);
ok('monthly urgent line when dry', mLow.some((t: string) => t.includes('الماء أقل من يوم')),
  JSON.stringify(mLow));
const dLow = daily('none', 0).missing.map((l: any) => l.textAr);
ok('daily urgent line when dry', dLow.some((t: string) => t.includes('الماء أقل من يوم')),
  JSON.stringify(dLow));

for (const t of [...mNone, ...dNone]) {
  if (t.includes(locked)) {
    ok('locked line under 12 words', t.split(/\s+/).length < 12, t);
  }
}

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31352 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
