// V3.1516 — citizen-investment treasury face read whole gold only:
// treasury 50 gold + 99 silver showed «الخزينة 50 ذهب» and the cap
// explanation «ربع فائض 50», hiding the 99 silver in the purse.
import { readFileSync } from 'node:fs';
import {
  citizenInvestmentFinancingProjectContractView,
  investmentRequestFactsLinesAr,
} from '../src/game/citizenInvestmentView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1516, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31516-investment-treasury-silver-test.ts'"));

const facts = investmentRequestFactsLinesAr({
  landPriceGold: 100, projectCostGold: 200, workingCapitalGold: 80,
  reserveGold: 70, purseGold: 10, financingGold: 300,
  treasuryGold: 50, treasurySilver: 99,
} as any);
ok('request facts name treasury gold and silver',
  facts.some((l) => l.includes('الخزينة 50 ذهب و99 فضة')),
  facts.join(' | '));

const wholeFacts = investmentRequestFactsLinesAr({
  landPriceGold: 100, projectCostGold: 200, workingCapitalGold: 80,
  reserveGold: 70, purseGold: 10, financingGold: 300,
  treasuryGold: 50, treasurySilver: 0,
} as any);
ok('whole treasury stays whole gold',
  wholeFacts.some((l) => l === 'الخزينة 50 ذهب'),
  wholeFacts.join(' | '));

const forgedFacts = investmentRequestFactsLinesAr({
  landPriceGold: 100, projectCostGold: 200, workingCapitalGold: 80,
  reserveGold: 70, purseGold: 10, financingGold: 300,
  treasuryGold: 50, treasurySilver: 999,
} as any);
ok('forged purse clamped under one gold',
  forgedFacts.some((l) => l.includes('الخزينة 50 ذهب و99 فضة')),
  forgedFacts.join(' | '));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const view = citizenInvestmentFinancingProjectContractView({
  ...base, gold: 50, treasurySilver: 99,
} as any);
ok('cap explanation names treasury gold and silver',
  view.linesAr.some((l) => l.includes('50 ذهب و99 فضة')),
  view.linesAr.join(' | '));

const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor passes treasury silver to facts',
  advisor.includes('treasurySilver: state.treasurySilver'));

for (const text of [...facts, ...view.linesAr]) {
  for (const part of text.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31516 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
