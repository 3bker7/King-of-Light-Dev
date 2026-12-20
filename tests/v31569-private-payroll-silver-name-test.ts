// V3.1569 — private payroll tax/grant ledger labels named the raw
// silver count («ضرائب مرتبات خاصة محتجزة (1500 فضة)»), hiding
// the gold part, although one real private wage passes one gold.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { formatSilverAr } from '../src/game/silver';
import { ledgerMemoSilver } from '../src/game/goldLedger';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1569, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31569-private-payroll-silver-name-test.ts'"));

function closeMonth(mode: 'take' | 'grant') {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  const owner = s.citizens[0];
  const worker = s.citizens[5];
  owner.wealth = 100000;
  owner.wageSilver = 0;
  worker.wealth = 0;
  worker.wageSilver = 0;
  worker.jobCubeId = 7;
  worker.jobSlot = 0;
  worker.jobThemeId = 'shop';
  worker.employerId = owner.id;
  worker.jobSinceMonth = 0;
  owner.spouseId = null;
  worker.spouseId = null;
  return runMonthlyProcessor({
    cubes: s.cubes.map((c: any) => c.id === 7
      ? { ...c, owner: 'player', privateOwnerId: owner.id,
          themeId: 'shop', degraded: false }
      : { ...c }),
    warehouse: { ...s.warehouse },
    prices: s.prices,
    inflationIndex: s.inflationIndex,
    population: s.population,
    gold: 100000,
    arrears: 0,
    salarySystem: {
      ...s.salarySystem,
      mode: 'monthly',
      choiceMade: true,
      choicePending: false,
      pendingMode: null,
      pendingEffectiveMonth: 0,
      unpaidSilver: 0,
    },
    treasurySilver: 0,
    citizenWealth: s.citizenWealth,
    citizens: s.citizens,
    nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords,
    monthlyBusinessTax: 0,
    landRequests: s.landRequests,
    privateAds: [{
      id: 'v31569-ad', ownerId: owner.id, cubeId: 7, themeId: 'shop',
      wage: 100, filledBy: worker.id,
    } as never],
    lastSpentMonth: 0,
    palaceOfPeople: { gold: 1000, heldEstates: 0 },
    peoplesBank: s.peoplesBank,
    taxPolicy: { mode, percent: 15 },
    day: 30,
    now: 1_700_000_000_000,
    rng: () => 0.5,
  } as never);
}

for (const mode of ['take', 'grant'] as const) {
  const res: any = closeMonth(mode);
  const item = res.ledgerItems.find((i: any) =>
    i.labelAr.includes(mode === 'take'
      ? 'ضرائب مرتبات خاصة محتجزة'
      : 'منح ملكية على المرتبات الخاصة'));
  ok(`${mode}: private payroll label present`, !!item,
    res.ledgerItems.map((i: any) => i.labelAr).join(' | '));
  if (!item) continue;
  const silver = Math.abs(item.memoSilver ?? item.amountSilver ?? 0);
  ok(`${mode}: aggregate passes one gold`, silver >= 100, String(silver));
  ok(`${mode}: label names gold and silver`,
    item.labelAr.includes(formatSilverAr(silver)), item.labelAr);
  ok(`${mode}: label not raw silver`,
    !item.labelAr.includes(`${silver} فضة`), item.labelAr);
  ok(`${mode}: label segments under 12 words`,
    item.labelAr.split(' — ').every((seg: string) =>
      seg.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12),
    item.labelAr);
  ok(`${mode}: exact silver amount kept`,
    Math.abs(item.amountSilver ?? 0) === silver &&
    ledgerMemoSilver({ ...item, id: 'm', day: 1 } as never) === 0,
    item.labelAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31569 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
