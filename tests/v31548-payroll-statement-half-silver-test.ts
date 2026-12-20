// V3.1548 — live-daily payroll accumulators settle in half-silver
// steps when arrears carry half silver, but the month-close
// statement floored paid / crew-due / crew-paid to whole silver,
// and the palace statement formatter rounded half silver up to a
// whole silver. The player saw a payroll statement that hid or
// overstated the half.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1548, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31548-payroll-statement-half-silver-test.ts'"));

function closeMonth(monthPaidSilver: number, monthCrewDueSilver: number,
  monthCrewPaidSilver: number) {
  const s = createFreshGameState(1_700_000_000_000, 4242);
  return runMonthlyProcessor({
    cubes: s.cubes.map((c) => ({ ...c })),
    warehouse: { ...s.warehouse },
    prices: s.prices,
    inflationIndex: s.inflationIndex,
    population: s.population,
    gold: 100000,
    arrears: 0,
    salarySystem: {
      ...s.salarySystem,
      mode: 'daily',
      choiceMade: true,
      choicePending: false,
      unpaidSilver: 0,
      monthDueSilver: 300,
      monthPaidSilver,
      monthCrewDueSilver,
      monthCrewPaidSilver,
    },
    dailySettlement: 'live',
    treasurySilver: 0,
    citizenWealth: s.citizenWealth,
    citizens: s.citizens,
    nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords,
    monthlyBusinessTax: 0,
    landRequests: s.landRequests,
    privateAds: s.privateAds,
    lastSpentMonth: 0,
    palaceOfPeople: { gold: 1000, heldEstates: 0 },
    peoplesBank: s.peoplesBank,
    taxPolicy: s.taxPolicy,
    day: 30,
    now: 1_700_000_000_000,
    rng: () => 0.5,
  });
}

const half = closeMonth(100.5, 200.5, 150.5);
ok('paid accumulator keeps half silver',
  half.lastPayroll.paid === 1.005, String(half.lastPayroll.paid));
ok('crew due accumulator keeps half silver',
  half.lastPayroll.crewDue === 2.005, String(half.lastPayroll.crewDue));
ok('crew paid accumulator keeps half silver',
  half.lastPayroll.crewPaid === 1.505, String(half.lastPayroll.crewPaid));

const whole = closeMonth(100, 200, 150);
ok('whole accumulators stay whole',
  whole.lastPayroll.paid === 1 &&
  whole.lastPayroll.crewDue === 2 &&
  whole.lastPayroll.crewPaid === 1.5,
  JSON.stringify(whole.lastPayroll));

const forged = closeMonth(100.74, -0.5, 150.26);
ok('forged accumulators clip to half steps',
  forged.lastPayroll.paid === 1.005 &&
  forged.lastPayroll.crewDue === 0 &&
  forged.lastPayroll.crewPaid === 1.505,
  JSON.stringify(forged.lastPayroll));

// The palace statement names the half, never rounds it up.
ok('statement amount names half silver',
  formatGoldAmountAr(half.lastPayroll.crewDue ?? 0) ===
    '2 ذهب و0.5 فضة',
  formatGoldAmountAr(half.lastPayroll.crewDue ?? 0));
ok('lone half silver named by its half',
  formatGoldAmountAr(0.005) === '0.5 فضة', formatGoldAmountAr(0.005));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector statement uses exact formatter',
  inspector.includes('const fmtGoldSilver = (gold: number) =>\n      formatGoldAmountAr(gold);') &&
  !inspector.includes('const silver = Math.round(Math.max(0, gold) * 100);'));

for (const text of [
  formatGoldAmountAr(half.lastPayroll.crewDue ?? 0),
  formatGoldAmountAr(half.lastPayroll.crewPaid ?? 0),
]) {
  ok('line under 12 words',
    text.split(/\s+/).filter(Boolean).length < 12, text);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31548 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
