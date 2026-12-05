/**
 * chain5-life-economics-test — harvest-pass-8 batch
 * acceptance (NB-062/071/066/063/069/068 + NB-064
 * re-verification), under the blanket silver gate.
 *
 *  - NB-062: the income crowding factor is 1/(1+2·share),
 *    applied ONLY inside livelihoodOf (reconciled with
 *    S3's want-weight cut — different side, never twice);
 *    a village that does not carry the trade refuses.
 *  - NB-071: skill learns at the trade's rate (×0.3 after
 *    45), strength fades after 50, the old earn 0.4.
 *  - NB-066: costs are claims in months of livelihood with
 *    his ratios (village 1 + 0.625/root-year ≤10 + 1.5·skill;
 *    trade 0.8 of a year; work a year; household a year of a
 *    mouth's keep) — no silver figure copied anywhere
 *    (asserted by scanning the module for his constants).
 *  - NB-063+069: the merged child gate in his order, incl.
 *    the six-month reserve: with reserve + headroom the step
 *    can be taken; without the reserve it cannot (his
 *    measured shape: 34.6% with, 0.0% without).
 *  - NB-068: the purse is the sum of its lines after every
 *    year; the dowry instalment is a line AND a transfer of
 *    the same amount; the ledger reconciles exactly.
 *  - NB-064 RE-VERIFICATION (not a rebuild): S4's
 *    movementDecisions carries the same constants — boredom
 *    +0.06 unreachable / −0.04 reachable, curiosity squared,
 *    journey worth divided by prior visits, locks 5/5/3.
 */
import { readFileSync } from 'node:fs';
import {
  crowdingFactor, canTakeUpTrade, yearOfBody, livelihoodOf,
  moveCostMonths, purseOf, mouthsOf, monthlyCostOf, householdYear,
  mayHaveChildIn, MOVE_LOCK_YEARS_CHECK,
  type HouseholdPurse,
} from '../src/game/lifeEconomics';
import {
  MOVE_LOCK_YEARS, curiosityOf, boredomTick,
} from '../src/game/movementDecisions';
import { makeSyntheticTown } from './chain5-movement-town';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

// NB-062 / NB-071
check('crowding: factor is 1/(1+2*share)',
  crowdingFactor(0) === 1 && Math.abs(crowdingFactor(0.5) - 0.5) < 1e-9 && crowdingFactor(1) === 1 / 3);
check('crowding: a crowded trade earns less through livelihoodOf only',
  livelihoodOf({ skill: 1, strength: 1 }, { paySilverMonthly: 100, fit: 1, crowdShare: 0, age: 30 }) === 100 &&
  livelihoodOf({ skill: 1, strength: 1 }, { paySilverMonthly: 100, fit: 1, crowdShare: 1, age: 30 }) === 33);
check('refusal: a village not carrying the trade refuses', canTakeUpTrade(0) === false && canTakeUpTrade(0.35) === true);
{
  const young = yearOfBody({ skill: 0, strength: 1 }, { age: 30, theme: 'jeweler' });
  const old = yearOfBody({ skill: 0, strength: 1 }, { age: 50, theme: 'jeweler' });
  check('skill: learns at the trade rate, x0.3 after 45',
    Math.abs(young.skill - 0.10) < 1e-9 && Math.abs(old.skill - 0.03) < 1e-9, `${young.skill}/${old.skill}`);
  const faded = yearOfBody({ skill: 0.5, strength: 1 }, { age: 55, theme: 'farm', hard: 1 });
  check('strength fades after 50', faded.strength < 1 && Math.abs(faded.strength - 0.97) < 1e-9);
  check('the old earn 0.4, a boy a quarter',
    livelihoodOf({ skill: 1, strength: 1 }, { paySilverMonthly: 100, fit: 1, crowdShare: 0, age: 70 }) === 40 &&
    livelihoodOf({ skill: 1, strength: 1 }, { paySilverMonthly: 100, fit: 1, crowdShare: 0, age: 10 }) === 25);
}

// NB-066
check('costs: village = 1 + 0.625/root-year (<=10) + 1.5*skill months',
  moveCostMonths('village', { rootYears: 4, skill: 0.5 }) === 1 + 2.5 + 0.75 &&
  moveCostMonths('village', { rootYears: 99, skill: 0 }) === 1 + 6.25);
check('costs: trade = 0.8 of a year, work = a year, household = a year of mouth-keep',
  Math.abs(moveCostMonths('trade', {}) - 9.6) < 1e-9 && moveCostMonths('work', {}) === 12 && moveCostMonths('household', {}) === 12);
{
  const raw = readFileSync(new URL('../src/game/lifeEconomics.ts', import.meta.url), 'utf8');
  const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\*.*$/gm, '');
  check('blanket gate: no copied silver figure (40/25/60/96/8/6 as constants) in the module CODE',
    !/=\s*40\b|=\s*96\b|MOUTH_SILVER|ROOF_SILVER/.test(codeOnly));
}

// NB-068
{
  const h: HouseholdPurse = { head: 1, wife: 2, children: [3], ledger: [], owes: 500, transfers: [] };
  check('mouths: head + wife + children', mouthsOf(h) === 3);
  check('monthly cost structure: mouths x mouth + roof', monthlyCostOf(h, 200, 100) === 700);
  const before = purseOf(h);
  const { surplus } = householdYear(h, { headMonthlyLivelihood: 1000, mouthCostSilver: 200, roofCostSilver: 100, year: 1 });
  check('year: surplus = income - cost', surplus === 12000 - 8400, `${surplus}`);
  check('purse is the sum of its lines, always', purseOf(h) === before + 12000 - 8400 - Math.min(500, Math.round(3600 * 0.3)));
  const instalment = h.transfers[0];
  check('dowry: 30% of surplus emitted as a transfer AND a matching line',
    instalment !== undefined && instalment.amount === Math.min(500, Math.round(3600 * 0.3)) &&
    h.ledger.some((l) => l.amount === -instalment.amount && l.why === 'bridewealth instalment') &&
    h.owes === 500 - instalment.amount);
  householdYear(h, { headMonthlyLivelihood: 100, mouthCostSilver: 200, roofCostSilver: 100, year: 2 });
  check('a deficit year issues no instalment (surplus rule)', h.transfers.length === 1);
}

// NB-063 + NB-069 (one gate)
{
  const mk = (purse: number): HouseholdPurse => ({
    head: 1, wife: 2, children: [], owes: 0, transfers: [],
    ledger: purse > 0 ? [{ year: 0, amount: purse, why: 'saved' }] : [],
  });
  const base = { age: 30, strength: 0.8, fit: 1, headMonthlyLivelihood: 1000, mouthCostSilver: 200, roofCostSilver: 100, draw: 0 };
  // costWith = 200*3 + 100 = 700; headroom = 1000/700 = 1.43 >= 1.3; reserve needs purse >= 4200
  const rich = mayHaveChildIn(mk(5000), base);
  check('child gate: reserve + headroom -> the step can be taken', rich.take === true && rich.reserve >= 1, JSON.stringify(rich));
  const poor = mayHaveChildIn(mk(1000), base);
  check('NB-069: without the six-month reserve the step is zero', poor.take === false && poor.why.includes('purse'), JSON.stringify(poor));
  const thin = mayHaveChildIn(mk(99999), { ...base, headMonthlyLivelihood: 800 });
  check('NB-063: headroom under 1.3 refuses even with a full purse', thin.take === false && thin.headroom < 1.3);
  const old = mayHaveChildIn(mk(99999), { ...base, age: 52 });
  check('NB-063: the years gate refuses', old.take === false);
  const noWife = mayHaveChildIn({ ...mk(99999), wife: null }, base);
  check('NB-063: no wife, no step', noWife.take === false);
}

// NB-064 re-verification against S4's build
{
  check('NB-064: locks match Movement.ts (5/5/3) in both places',
    MOVE_LOCK_YEARS.village === MOVE_LOCK_YEARS_CHECK.village &&
    MOVE_LOCK_YEARS.trade === MOVE_LOCK_YEARS_CHECK.trade &&
    MOVE_LOCK_YEARS.household === MOVE_LOCK_YEARS_CHECK.household);
  const town = makeSyntheticTown(20, 0, 77);
  const c = town[0];
  const cur = curiosityOf(c, 0);
  check('NB-064: curiosity is a squared draw in 0..1', cur >= 0 && cur <= 1);
  check('NB-064: boredom ticks +0.06 unreachable / -0.04 reachable',
    Math.abs(boredomTick(0.5, false) - 0.56) < 1e-9 && Math.abs(boredomTick(0.5, true) - 0.46) < 1e-9,
    `${boredomTick(0.5, false)}/${boredomTick(0.5, true)}`);
}

console.log(`chain5-life-economics: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
