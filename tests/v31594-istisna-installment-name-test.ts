// V3.1594 — istisna installment faces still named fractional gold
// bare («باقي 37.5 ذهب», «مؤجل 18.75 ذهب») in the bank view, the
// bank overlay clean-record row, and the advisor monthly/daily
// lines, hiding the silver part V3.1593 named on the repay faces.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { advisorBriefing } from '../src/game/advisor';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1594, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31594-istisna-installment-name-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const withIstisna = (status: string): any => ({
  ...base, gold: 0, treasurySilver: 0,
  constructionIstisna: {
    ...base.constructionIstisna, status,
    principal: 100, margin: 12.5, repayable: 112.5, paidSoFar: 75,
    deferredDue: 18.75, monthsElapsed: 4,
  },
});
// owed = 37.5 gold = 37 gold + 50 silver; deferred 18.75 = 18 + 75.

const bankLines = bankRequestSourceRepaymentView(withIstisna('active')).linesAr;
const owed = bankLines.find((l) => l.startsWith('باقي ')) ?? '';
const next = bankLines.find((l) => l.startsWith('القسط القادم')) ?? '';
ok('bank owed names gold/silver', owed.includes('37 ذهب و50 فضة'), owed);
ok('bank next due names gold/silver',
  /القسط القادم \d+ ذهب و\d+(\.\d)? فضة/.test(next), next);

const frozen = advisorBriefing(withIstisna('frozen')).lines
  .find((l: any) => l.textAr.includes('استصناع مجمّد'))?.textAr ?? '';
ok('advisor frozen owed named', frozen.includes('37 ذهب و50 فضة'), frozen);
ok('advisor frozen deferred named', frozen.includes('18 ذهب و75 فضة'), frozen);

const active = advisorBriefing(withIstisna('active')).lines
  .find((l: any) => l.textAr.includes('أقساط مؤجلة'))?.textAr ?? '';
ok('advisor deferred named', active.includes('18 ذهب و75 فضة'), active);
ok('advisor repayable named', active.includes('112 ذهب و50 فضة'), active);

const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('overlay deferred uses formatter',
  overlay.includes('قسط متأخر ${formatGoldAmountAr(ist.deferredDue)}'));

for (const [name, text] of [['owed', owed], ['next', next],
  ['frozen', frozen], ['active', active]] as [string, string][]) {
  ok(`${name} not decimal gold`, !/\d+\.\d+\s*ذهب/.test(text), text);
  for (const line of text.split('\n')) {
    ok(`${name} line under 12 words`,
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
  ok(`${name} grammar gate passes`, checkGrammar(text).pass, text);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31594 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
