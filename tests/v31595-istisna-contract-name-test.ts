// V3.1595 — istisna contract-card amounts and overdue faces still
// named fractional gold bare («18.75 ذهب», «تأجّل 18.75») or floored
// it («متأخر 18 ذهب»), hiding the silver part.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { evaluateIstisnaEligibility } from '../src/game/construction';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1595, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31595-istisna-contract-name-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const state: any = {
  ...base, arrears: 0,
  salarySystem: { ...base.salarySystem, unpaidSilver: 0 },
  constructionIstisna: {
    ...base.constructionIstisna, status: 'active',
    principal: 100, margin: 12.5, repayable: 112.5, paidSoFar: 75,
    deferredDue: 18.75, monthsElapsed: 4,
  },
};
const block = evaluateIstisnaEligibility(state, {
  cost: 100, ownFunds: 65, remaining: 35, themeId: 'shop' as any,
}).block;
ok('overdue block reason', block?.reason === 'overdue', JSON.stringify(block));
ok('overdue names gold/silver',
  !!block && block.detailAr.includes('18 ذهب و75 فضة'), block?.detailAr);
ok('overdue not floored gold',
  !!block && !/متأخر 18 ذهب(?! و)/.test(block.detailAr), block?.detailAr);

const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
for (const [name, expr] of [
  ['margin', 'ist.margin'], ['repayable', 'ist.repayable'],
  ['paid', 'ist.paidSoFar'], ['owed', 'owed'], ['next due', 'nextDue'],
  ['deferred', 'ist.deferredDue'],
] as [string, string][]) {
  ok(`contract card ${name} uses formatter`,
    overlay.includes(`{formatGoldAmountAr(${expr})}`), expr);
  ok(`contract card ${name} not raw gold`,
    !overlay.includes(`{${expr}} ذهب`), expr);
}

const construction = readFileSync('src/game/construction.ts', 'utf8');
ok('missed fax names gold/silver',
  construction.includes('تأجّل ${formatGoldAmountAr(m.deferredDue)}'));
ok('missed fax not bare amount',
  !construction.includes('تأجّل ${m.deferredDue} بلا زيادة'));

const text = block?.detailAr ?? '';
ok('overdue not decimal gold', !/\d+\.\d+\s*ذهب/.test(text), text);
for (const line of text.split('\n')) {
  ok('overdue line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}
ok('overdue grammar gate passes', checkGrammar(text).pass, text);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31595 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
