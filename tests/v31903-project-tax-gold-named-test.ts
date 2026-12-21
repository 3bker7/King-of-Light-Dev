// V3.1903 — the land-sale decree face printed the monthly
// project tax currencyless («ضريبة مشروع شهريًا: 8 + 2 عن
// كل موظف») while the tax itself settles in gold
// (monthlyProcessor dueTax = 8 + employees * 2, transferGold).
// Name the currency on both amounts. Display only; no tax
// or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1903, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31903-project-tax-gold-named-test.ts'"));

const src = readFileSync('src/game/gameState.ts', 'utf8');
const named = 'ضريبة مشروع شهريًا: 8 ذهب + 2 ذهب عن كل موظف';
ok('both decree branches name gold',
  src.split(named).length - 1 === 2,
  `occurrences=${src.split(named).length - 1}`);
ok('no currencyless tax face',
  !src.includes('ضريبة مشروع شهريًا: 8 + 2'));
ok('tax line under 12 words', words(named) < 12, `${words(named)}`);

// Numbers unchanged: the settlement formula stays 8 + 2/employee.
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok('tax formula unchanged', monthly.includes('const dueTax = 8 + employees * 2;'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31903 OK ${pass}/${pass}` : `v31903 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
