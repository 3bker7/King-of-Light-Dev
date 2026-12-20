// V3.1551 — an owner's purse settles in half-silver steps to 99.5,
// but private wage payment floored his purse to whole silver: a
// half silver he truly held never paid the worker or the recorded
// wage debt, and the creditor stayed short while the money sat
// there. Debt readers also floored the remainder, so a half-silver
// remainder would vanish on the next read.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runPrivatePayroll } from '../src/game/privateJobs';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1551, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31551-private-wage-half-silver-test.ts'"));

const cit = (id: number, wealth: number, wageSilver = 0, extra: any = {}) => ({
  id, name: 'x', wealth, wageSilver, ageMonths: 360, attrs: {},
  parentIds: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  employerId: null, jobSinceMonth: null, cvFiled: false,
  cvFiledMonth: null, ...extra,
} as any);
const worker = () => cit(2, 0, 0, {
  jobCubeId: 7, jobSlot: 0, jobThemeId: 'shop', employerId: 1,
  jobSinceMonth: 0,
});
const ad = (extra: any = {}) => ({
  id: 'a', ownerId: 1, cubeId: 7, themeId: 'shop', wage: 14,
  filledBy: 2, ...extra,
} as any);

// Recorded debt 2 gold, owner holds 1 gold + 99.5 silver: the whole
// purse pays, leaving a half-silver remainder recorded, not hidden.
const debt = runPrivatePayroll({
  citizens: [cit(1, 1, 99.5), cit(2, 0)],
  privateAds: [ad({ filledBy: null, unpaidWage: 2, unpaidWageSilver: 0, unpaidWorkerId: 2 })],
  totalMonths: 1, cadence: 'daily', dayOfMonth: 2,
});
ok('owner half silver pays recorded debt',
  debt.citizens[1].wealth === 1 && debt.citizens[1].wageSilver === 99.5,
  JSON.stringify(debt.citizens.map((c: any) => [c.wealth, c.wageSilver])));
ok('half-silver debt remainder recorded',
  debt.privateAds[0].unpaidWage === 0 &&
  debt.privateAds[0].unpaidWageSilver === 0.5,
  JSON.stringify(debt.privateAds[0]));
ok('owner purse emptied exactly',
  debt.citizens[0].wealth === 0 && debt.citizens[0].wageSilver === 0);

// The recorded half-silver remainder settles next time the owner
// holds a half silver — it is not floored away on read.
const settleHalf = runPrivatePayroll({
  citizens: [cit(1, 0, 0.5), cit(2, 0)],
  privateAds: [ad({ filledBy: null, unpaidWage: 0, unpaidWageSilver: 0.5, unpaidWorkerId: 2 })],
  totalMonths: 1, cadence: 'daily', dayOfMonth: 3,
});
ok('half-silver remainder settles, not floored away',
  settleHalf.citizens[1].wageSilver === 0.5 &&
  settleHalf.privateAds[0].unpaidWageSilver === 0 &&
  settleHalf.privateAds[0].unpaidWorkerId === null,
  JSON.stringify([settleHalf.citizens[1].wageSilver, settleHalf.privateAds[0]]));

// Daily wage due 46 silver (wage 14, day 1), owner holds 45.5:
// pays 45.5, records 0.5 debt — never withholds his half silver.
const daily = runPrivatePayroll({
  citizens: [cit(1, 0, 45.5), worker()],
  privateAds: [ad()],
  totalMonths: 1, cadence: 'daily', dayOfMonth: 1,
});
ok('daily wage pays owner half silver',
  daily.citizens[1].wageSilver === 45.5,
  String(daily.citizens[1].wageSilver));
ok('daily shortfall records half silver',
  daily.privateAds[0].unpaidWageSilver === 0.5 &&
  daily.privateAds[0].unpaidWorkerId === 2,
  JSON.stringify(daily.privateAds[0]));

// Whole-silver payment unchanged.
const whole = runPrivatePayroll({
  citizens: [cit(1, 1, 0), cit(2, 0)],
  privateAds: [ad({ filledBy: null, unpaidWage: 0, unpaidWageSilver: 46, unpaidWorkerId: 2 })],
  totalMonths: 1, cadence: 'daily', dayOfMonth: 2,
});
ok('whole silver debt unchanged',
  whole.citizens[1].wageSilver === 46 &&
  whole.privateAds[0].unpaidWageSilver === 0);

// Forged remainder clips at 99.5 on every debt reader.
for (const path of ['src/game/privateJobs.ts', 'src/game/payroll.ts', 'src/game/save.ts']) {
  const src = readFileSync(path, 'utf8');
  ok(`debt reader keeps half in ${path}`,
    !src.includes('Math.min(99, Math.max(0, Math.floor(ad.unpaidWageSilver') &&
    !src.includes('Math.min(99, Math.max(0, Math.floor(a.unpaidWageSilver'));
}

const line = `أجور متأخرة: ${formatGoldAmountAr(0.005)}.`;
ok('line under 12 words', line.split(/\s+/).filter(Boolean).length < 12, line);
ok('half silver named by its half', line.includes('0.5 فضة'), line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31551 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
