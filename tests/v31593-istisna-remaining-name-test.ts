// V3.1593 — istisna remaining lines named the balance as bare
// decimal gold («باقي 37.5 ذهب») or with no currency at all
// («باقي الاستصناع 37.5،»): repayable/paidSoFar settle in
// fractional gold, so the silver part was hidden. All remaining
// faces now name gold/silver through formatGoldAmountAr.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { executeActivateIstisna, executeRepayIstisnaFull } from '../src/game/construction';
import { formatGoldAmountAr } from '../src/game/silver';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1593, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31593-istisna-remaining-name-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const withIstisna = (status: string, gold: number): any => ({
  ...base, gold, treasurySilver: 0,
  constructionIstisna: {
    ...base.constructionIstisna, status,
    principal: 100, margin: 12.5, repayable: 112.5, paidSoFar: 75,
  },
});
// remaining = 37.5 gold = 37 gold + 50 silver.
ok('formatter names both', formatGoldAmountAr(37.5) === '37 ذهب و50 فضة',
  formatGoldAmountAr(37.5));

const faces: [string, string][] = [
  ['activate active', executeActivateIstisna(withIstisna('active', 0)).errorAr ?? ''],
  ['activate frozen', executeActivateIstisna(withIstisna('frozen', 0)).errorAr ?? ''],
  ['repay short', executeRepayIstisnaFull(withIstisna('active', 0)).errorAr ?? ''],
];
for (const [name, text] of faces) {
  ok(`${name} names gold/silver`, text.includes('37 ذهب و50 فضة'), text);
  ok(`${name} not decimal gold`, !/\d+\.\d+\s*ذهب/.test(text), text);
  ok(`${name} not bare number`, !/37\.5/.test(text), text);
  for (const line of text.split('\n')) {
    ok(`${name} line under 12 words`,
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
  ok(`${name} grammar gate passes`, checkGrammar(text).pass, text);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31593 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
