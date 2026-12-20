// V3.1509 — daily briefing arrears line read whole gold only:
// silver-only arrears got no guidance line, mixed arrears hid
// their silver, and the line claimed satisfaction stays lowered
// until settlement while the real deduction is gradual.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing, type DailyBriefingInput } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1509, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31509-daily-arrears-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
function input(over: Partial<DailyBriefingInput>): DailyBriefingInput {
  return {
    day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: 99,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
    ...over,
  } as DailyBriefingInput;
}
const arrearsLine = (b: any) =>
  [...b.events, ...b.missing, ...b.guidance]
    .find((l: any) => l.textAr.includes('متأخرات رواتب'));

// Silver-only arrears: 0 gold + 99 silver must speak.
const silverOnly = arrearsLine(computeDailyBriefing(input({
  arrears: 0, arrearsSilver: 99,
} as any)));
ok('silver-only arrears get daily line', !!silverOnly, 'missing');
ok('silver-only line names exact silver',
  !!silverOnly && silverOnly.textAr.includes('99 فضة'), silverOnly?.textAr);
ok('silver-only line goes to bank',
  silverOnly?.action?.type === 'open_bank', JSON.stringify(silverOnly?.action));

// Mixed arrears name gold and silver, deduction gradual.
const mixed = arrearsLine(computeDailyBriefing(input({
  arrears: 2, arrearsSilver: 99,
} as any)));
ok('mixed arrears name gold and silver',
  !!mixed && mixed.textAr.includes('2 ذهب و99 فضة'), mixed?.textAr);
ok('deduction named gradual, not until settlement',
  !!mixed && mixed.textAr.includes('بتخصم من الرضا بالتدريج') &&
    !mixed.textAr.includes('حتى تُسدَّد'), mixed?.textAr);
ok('every line under 12 words',
  !!mixed && mixed.textAr.split('\n').every(
    (l: string) => l.trim().split(/\s+/).length < 12), mixed?.textAr);

// No arrears at all stays silent.
const none = arrearsLine(computeDailyBriefing(input({
  arrears: 0, arrearsSilver: 0,
} as any)));
ok('no arrears silent', none === undefined, none?.textAr);

// Forged silver remainder clamps under one gold.
const forged = arrearsLine(computeDailyBriefing(input({
  arrears: 0, arrearsSilver: 5000,
} as any)));
ok('forged silver clamped',
  !!forged && forged.textAr.includes('99 فضة') &&
    !forged.textAr.includes('5000'), forged?.textAr);

// Caller passes the real silver remainder.
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('daily caller passes arrears silver',
  gs.includes('arrearsSilver: nextSalarySystem?.unpaidSilver'));

let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) st = gameReducer(st, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!st && Number.isFinite(st.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
