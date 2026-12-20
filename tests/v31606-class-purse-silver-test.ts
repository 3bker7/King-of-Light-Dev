// V3.1606 — class inputs floored the citizen purse to whole
// gold: classInputsFor added only floor(wageSilver / 100), so a
// citizen holding 19 gold + 99.5 silver read liquidity, realizable
// assets, net worth and class score as 19 gold, and the citizen
// card class explanation named only «19 ذهب». The purse fraction
// is real money (half-silver steps, forged clamped at 99.5).
import { readFileSync } from 'node:fs';
import {
  buildClassContext, classInputsFor, explainClassAr,
} from '../src/game/classes';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1606, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31606-class-purse-silver-test.ts'"));

const state: any = createFreshGameState(3);
function inputsFor(wealth: number, wageSilver: number) {
  const citizen = {
    ...state.citizens[0], wealth, wageSilver,
    jobCubeId: null, jobThemeId: null, employerId: null,
  };
  const citizens = [citizen, ...state.citizens.slice(1)];
  const ctx = buildClassContext(citizens, state.cubes);
  return { citizen, citizens, inputs: classInputsFor(citizen, ctx) };
}

const exact = inputsFor(19, 99.5);
ok('class liquidity keeps purse silver',
  Math.abs(exact.inputs.liquidityGold - 19.995) < 1e-9,
  JSON.stringify(exact.inputs));
ok('class realizable assets keep purse silver',
  Math.abs(exact.inputs.realizableAssetsGold - 19.995) < 1e-9,
  JSON.stringify(exact.inputs));
ok('class net worth keeps purse silver',
  Math.abs(exact.inputs.netWorthGold - 19.995) < 1e-9,
  JSON.stringify(exact.inputs));
ok('class score keeps purse silver',
  Math.abs(exact.inputs.score - 19.995) < 1e-9,
  JSON.stringify(exact.inputs));

const silverOnly = inputsFor(0, 99.5);
ok('silver-only class liquidity is not zero',
  Math.abs(silverOnly.inputs.liquidityGold - 0.995) < 1e-9,
  JSON.stringify(silverOnly.inputs));

const forged = inputsFor(19, 5000);
ok('forged purse silver clamped at fraction cap',
  Math.abs(forged.inputs.liquidityGold - 19.995) < 1e-9,
  JSON.stringify(forged.inputs));
const negative = inputsFor(19, -50);
ok('negative purse silver reads zero',
  negative.inputs.liquidityGold === 19, JSON.stringify(negative.inputs));
const nan = inputsFor(19, NaN);
ok('NaN purse silver reads zero',
  nan.inputs.liquidityGold === 19, JSON.stringify(nan.inputs));

const explanation = explainClassAr(
  exact.citizen, exact.citizens, state.cubes, 36);
ok('class explanation names net gold and silver',
  explanation.reasonsAr.some((r) =>
    r.includes('صافي ثروته 19 ذهب و99.5 فضة')),
  JSON.stringify(explanation.reasonsAr));
ok('class explanation names realizable gold and silver',
  explanation.reasonsAr.some((r) =>
    r.includes('حاجات تتباع 19 ذهب و99.5 فضة')),
  JSON.stringify(explanation.reasonsAr));
ok('class explanation names liquidity gold and silver',
  explanation.reasonsAr.some((r) =>
    r.includes('فلوس في الإيد 19 ذهب و99.5 فضة')),
  JSON.stringify(explanation.reasonsAr));

const silverExplanation = explainClassAr(
  silverOnly.citizen, silverOnly.citizens, state.cubes, 36);
ok('silver-only class explanation stays silver',
  silverExplanation.reasonsAr.some((r) =>
    r.includes('صافي ثروته 99.5 فضة')) &&
  !silverExplanation.reasonsAr.some((r) => r.includes('0 ذهب')),
  JSON.stringify(silverExplanation.reasonsAr));

for (const line of [...explanation.reasonsAr, ...silverExplanation.reasonsAr]) {
  ok('class reason under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
  ok('class reason grammar gate passes', checkGrammar(line).pass, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31606 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
