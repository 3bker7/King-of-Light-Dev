// V3.76 — living allowance measured on NET cash income.
// Measured cause (V3.73, 6x36 + citizen dump seed 1): balanced poverty
// 47.6% while the allowance read household income GROSS — before the
// king's own wage tax/grant transform — and counted an owner's book
// profit even when his pockets were empty (profit read as liquidity).
// An extractive household taxed 45% was measured as if it kept the
// whole wage; a grant household's bonus was invisible and it could be
// paid twice for the same basics. The allowance now measures the wage
// actually credited (applyWageTaxTransform) and caps owner book income
// at the cash actually in hand. Also: both save sanitizers dropped
// livingAllowancePaid/Households, so the panel/probe read a permanent
// zero after any reload while the money really moved.
// Run: bun tests/v376-living-allowance-net-income-test.ts
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { measureHouseholdIncome, runLivingAllowance } from '../src/game/livingAllowance';
import { serializeGameState } from '../src/game/save';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const s: any = createFreshGameState(3);
const cube = s.cubes.find((c: any) => c.themeId === 'farm') ?? s.cubes[10];
// One crown worker (farm wage 10, floored to 12) in a household of 4:
// basket = 4 x 5 = 20 at crops price 9.
const worker = {
  ...s.citizens[0], wealth: 0, householdId: 900,
  jobCubeId: cube.id, jobSlot: 0, jobThemeId: 'farm', employerId: null,
  birthMonth: -30 * 12,
};
const dep = (id: number) => ({
  ...s.citizens[1], id, wealth: 0, householdId: 900,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  birthMonth: -30 * 12,
});
const household = [worker, dep(901), dep(902), dep(903)];
const cubes = s.cubes.map((c: any) => c.id === cube.id ? { ...c, themeId: 'farm' } : c);

const gross = measureHouseholdIncome({
  members: household, cubes, minimumWageGold: 12, totalMonths: 36,
} as any);
check('gross measurement unchanged without a policy (legacy callers)', gross === 12, String(gross));

const extractive = measureHouseholdIncome({
  members: household, cubes, minimumWageGold: 12, totalMonths: 36,
  taxPolicy: { mode: 'take', percent: 45 },
} as any);
check('extractive income is net of the 45% wage tax (12 -> 7)', extractive === 7, String(extractive));

const grant = measureHouseholdIncome({
  members: household, cubes, minimumWageGold: 12, totalMonths: 36,
  taxPolicy: { mode: 'grant', percent: 25 },
} as any);
check('grant income includes the wage bonus (12 -> 15)', grant === 15, String(grant));

// Allowance end-to-end: extractive household due = basket 20 - net 7 = 13.
{
  const r: any = runLivingAllowance({
    citizens: household, cubes, gold: 1000,
    palaceOfPeople: { gold: 0, heldEstates: 0 },
    inflationIndex: 100, minimumWageGold: 12, totalMonths: 36,
    lastMonthRevenueGold: 1000, prices: { crops: 9 },
    taxPolicy: { mode: 'take', percent: 45 },
  } as any);
  check('extractive allowance pays the net-income gap (13)', r.totalPaid === 13 && r.totalDue === 13,
    JSON.stringify(r.recipients));
}
// Grant household of 3: basket 15, net income 15 -> no double payment.
{
  const r: any = runLivingAllowance({
    citizens: household.slice(0, 3), cubes, gold: 1000,
    palaceOfPeople: { gold: 0, heldEstates: 0 },
    inflationIndex: 100, minimumWageGold: 12, totalMonths: 36,
    lastMonthRevenueGold: 1000, prices: { crops: 9 },
    taxPolicy: { mode: 'grant', percent: 25 },
  } as any);
  check('grant household is not paid twice for the same basics', r.totalPaid === 0,
    JSON.stringify(r.recipients));
}
// Owner book profit is not liquidity: net +100 on paper, 5 cash in hand.
{
  const owner = { ...dep(910), wealth: 5, householdId: 910 };
  const ownCubes = cubes.map((c: any) => c.id === cube.id
    ? { ...c, privateOwnerId: 910, themeId: 'bakery',
        privateBooksLastMonth: { sales: 150, purchases: 20, wages: 14, upkeep: 1, tax: 15 } }
    : c);
  const inc = measureHouseholdIncome({
    members: [owner], cubes: ownCubes, minimumWageGold: 12, totalMonths: 36,
  } as any);
  check('owner income capped at cash in hand, not paper profit', inc === 5, String(inc));
}
// Sanitizers preserve the allowance lines across a save/hydrate round trip.
{
  const st: any = createFreshGameState(3);
  st.lastMonthStats = { ...st.lastMonthStats, livingAllowancePaid: 37, livingAllowanceHouseholds: 4, livingAllowanceDue: 51 };
  const restored: any = hydrateGameState(serializeGameState(st, 1_700_000_000_000));
  check('livingAllowancePaid survives save/hydrate',
    restored.lastMonthStats.livingAllowancePaid === 37,
    JSON.stringify(restored.lastMonthStats));
  check('livingAllowanceHouseholds survives save/hydrate',
    restored.lastMonthStats.livingAllowanceHouseholds === 4);
  check('livingAllowanceDue survives save/hydrate (due-paid gap visible)',
    restored.lastMonthStats.livingAllowanceDue === 51);
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
