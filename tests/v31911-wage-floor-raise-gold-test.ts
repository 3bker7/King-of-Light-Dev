// V3.1911 — the wage-floor raise toast named gold only on the new
// amount («اترفع الحد الأدنى للأجور من 12 إلى 15 ذهب شهريًا»),
// while every sibling refusal in the same decree names gold on both
// amounts. Name the old floor's gold too. Display only; no wage
// number or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GENESIS_MINIMUM_WAGE_GOLD } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1911, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31911-wage-floor-raise-gold-test.ts'"));

ok('genesis floor pinned', GENESIS_MINIMUM_WAGE_GOLD === 12,
  String(GENESIS_MINIMUM_WAGE_GOLD));
const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const raised = gameReducer(fresh,
  { type: 'SET_MINIMUM_WAGE', amount: 15 } as never);
ok('floor raised', raised.minimumWageGold === 15,
  String(raised.minimumWageGold));
const toast = raised.toasts[raised.toasts.length - 1];
const text = toast?.message ?? '';
ok('both amounts name gold',
  text.includes('اترفع الحد الأدنى للأجور من 12 ذهب إلى 15 ذهب شهريًا.'),
  text);
ok('no bare old floor', !text.includes('من 12 إلى'), text);
for (const line of text.split('\n'))
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const src = readFileSync('src/game/gameState.ts', 'utf8');
ok('no bare raise template',
  !src.includes('اترفع الحد الأدنى للأجور من ${currentFloor} إلى'));
ok('raise names both gold',
  src.includes('اترفع الحد الأدنى للأجور من ${currentFloor} ذهب إلى ${amount} ذهب شهريًا.'));

// 60 ticks stay sound.
let t = raised;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31911 OK ${pass}/${pass}` : `v31911 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
