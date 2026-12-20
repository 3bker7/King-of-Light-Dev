// V3.1641 — istisna gold left bare on two player faces: the
// funding-source toast printed «ربح {margin}» with no currency
// while the istisna amount beside it names «ذهب», and the
// return-from-absence bank fax printed deferred installments as
// a bare raw number («بقيمة 12.505») although deferredDue keeps
// exact silver (V3.1602) and its sibling overdue line names it
// with formatGoldAmountAr. Name the currency on both.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import {
  describeFundingSourcesAr,
  type ConstructionFundingPlan,
} from '../src/game/construction';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1641, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31641-istisna-margin-currency-test.ts'"));

const plan = (over: Partial<ConstructionFundingPlan>): ConstructionFundingPlan => ({
  cost: 500, fromTreasury: 100, fromValve: 0, fromIstisna: 0,
  ok: true, shortfall: 0, istisnaBlock: null, pledgeCubeId: null,
  ...over,
});
const note = describeFundingSourcesAr(plan({ fromIstisna: 250 }), 0.1) ?? '';
ok('istisna amount names gold', note.includes('استصناع 250 ذهب'), note);
ok('istisna margin names gold', note.includes('ربح 25 ذهب'), note);
for (const line of note.split('\n'))
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).length < 12, line);

// Absence fax names deferred installments in gold/silver.
const saveSrc = readFileSync('src/game/save.ts', 'utf8');
ok('absence fax uses gold/silver naming',
  saveSrc.includes('تراكمت أقساط بقيمة ${formatGoldAmountAr(activeLoanOnReturn.deferredDue)}'));
ok('absence fax no bare raw amount',
  !saveSrc.includes('بقيمة ${activeLoanOnReturn.deferredDue}'));

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
