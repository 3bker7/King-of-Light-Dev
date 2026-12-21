// V3.1959 — the bank loan-term button printed a fixed plural for
// every term: «12 أشهر», while the sibling duration faces name
// the counted noun through monthsCountAr (V3.1689, fixed there in
// V3.1767/V3.1869: «المدة 3 أشهر أو 6 أشهر أو 12 شهر»). The
// button now uses the same helper. Display only; loan terms,
// rates and no frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { LOAN_TERMS } from '../src/game/bank';
import { monthsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1959, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31959-bank-loan-term-button-months-counted-noun-test.ts'"));

ok('loan terms pinned', JSON.stringify(LOAN_TERMS) === '[3,6,12]',
  JSON.stringify(LOAN_TERMS));
ok('three months plural', monthsCountAr(3) === '3 أشهر', monthsCountAr(3));
ok('six months plural', monthsCountAr(6) === '6 أشهر', monthsCountAr(6));
ok('twelve months singular', monthsCountAr(12) === '12 شهر', monthsCountAr(12));
ok('button label under 12 words',
  monthsCountAr(12).split(/\s+/).filter(Boolean).length < 12, monthsCountAr(12));

const src = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('source uses monthsCountAr for term', src.includes('{monthsCountAr(t)}'));
ok('source imports monthsCountAr', /monthsCountAr,?\n?\} from '\.\.\/game\/countNounAr'/.test(src)
  || src.includes('monthsCountAr,'));
ok('no fixed plural term button left', !src.includes('{t} أشهر'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31959 OK ${pass}/${pass}` : `v31959 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
