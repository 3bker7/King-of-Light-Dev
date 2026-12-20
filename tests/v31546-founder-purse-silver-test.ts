// V3.1546 — founder purse settles in half-silver steps to 99.5
// beside whole-gold wealth, but the investment request faces named
// it from whole gold alone: a founder holding 20 gold + 99.5 silver
// read «معاه 20 ذهب» on the advisor facts, the inspector facts and
// the request lines, hiding the 99.5 silver in his purse — the
// same face already names the treasury purse exactly (V3.1516).
import { readFileSync } from 'node:fs';
import {
  citizenInvestmentFinancingProjectContractView,
  investmentRequestFactsLinesAr,
  investmentRequestInspectorLinesAr,
} from '../src/game/citizenInvestmentView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1546, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31546-founder-purse-silver-test.ts'"));

const facts = investmentRequestFactsLinesAr({
  landPriceGold: 100, projectCostGold: 200, workingCapitalGold: 80,
  reserveGold: 70, purseGold: 20, purseSilver: 99.5, financingGold: 300,
  treasuryGold: 50, treasurySilver: 0,
} as any);
ok('advisor facts name founder gold and silver',
  facts.some((l) => l === 'معاه 20 ذهب و99.5 فضة'),
  facts.join(' | '));

const inspector = investmentRequestInspectorLinesAr({
  purseGold: 20, purseSilver: 99.5,
  landPriceGold: 100, projectCostGold: 200, crewNeeded: 3,
} as any);
ok('inspector facts name founder gold and silver',
  inspector.some((l) => l === 'معاه دلوقتي 20 ذهب و99.5 فضة'),
  inspector.join(' | '));

const wholeFacts = investmentRequestFactsLinesAr({
  landPriceGold: 100, projectCostGold: 200, workingCapitalGold: 80,
  reserveGold: 70, purseGold: 20, purseSilver: 0, financingGold: 300,
  treasuryGold: 50, treasurySilver: 0,
} as any);
ok('whole purse stays whole gold',
  wholeFacts.some((l) => l === 'معاه 20 ذهب'),
  wholeFacts.join(' | '));

const forgedFacts = investmentRequestFactsLinesAr({
  landPriceGold: 100, projectCostGold: 200, workingCapitalGold: 80,
  reserveGold: 70, purseGold: 20, purseSilver: 999, financingGold: 300,
  treasuryGold: 50, treasurySilver: 0,
} as any);
ok('forged purse clamped at 99.5',
  forgedFacts.some((l) => l === 'معاه 20 ذهب و99.5 فضة'),
  forgedFacts.join(' | '));

// Live request row carries the applicant purse silver into its lines.
const base: any = createFreshGameState(1_700_000_000_000, 4242);
const founder = base.citizens[0];
founder.wealth = 20;
founder.wageSilver = 99.5;
const cube = base.cubes.find((c: any) => c.owner === 'player' && !c.themeId)
  ?? base.cubes[0];
base.landRequests = [{
  id: 'req-v31546', citizenId: founder.id, cubeId: cube.id,
  businessThemeId: 'shop', price: 100, projectCost: 200,
  workingCapitalGold: 80, reserveGold: 70, planTotal: 450,
  selfContribution: 20, grantAsk: 300, month: base.totalMonths,
  crewNeeded: 3, reasonAr: 'عاوز يفتح محل',
}];
const view = citizenInvestmentFinancingProjectContractView(base);
const row: any = view.requests[0];
ok('request row carries purse silver', row?.purseSilver === 99.5,
  JSON.stringify(row?.purseSilver));
ok('request lines name founder gold and silver',
  !!row && row.linesAr.some((l: string) =>
    l.startsWith('معاه 20 ذهب و99.5 فضة')),
  row?.linesAr?.join(' | ') ?? 'no row');

const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor passes purse silver to facts',
  advisor.includes('purseSilver: row.purseSilver'));
const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector passes purse silver to facts',
  insp.includes('purseSilver: row.purseSilver'));

for (const text of [...facts, ...inspector, ...(row?.linesAr ?? [])]) {
  for (const part of text.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31546 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
