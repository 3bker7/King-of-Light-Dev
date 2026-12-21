// V3.1866 — same-name citizen search hint printed bare counts
// («1 من 2 بنفس الاسم») while sibling citizen faces name
// citizens. Display only.
import { readFileSync } from 'node:fs';
import { searchEverything } from '../src/game/globalSearch';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1866, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31866-search-same-name-citizens-count-test.ts'"));

const twins = [
  { id: 11, name: 'سامي المغربي' },
  { id: 27, name: 'سامي المغربي' },
];
const rows = searchEverything('سامي المغربي', 12, { citizens: twins })
  .filter((r) => r.kind === 'citizen');
ok('two same-name rows', rows.length === 2, JSON.stringify(rows));
ok('first names citizens both sides',
  rows.some((r) => r.hintAr.includes('(1 مواطن من 2 مواطنين بنفس الاسم)')),
  JSON.stringify(rows.map((r) => r.hintAr)));
ok('second names citizens both sides',
  rows.some((r) => r.hintAr.includes('(2 مواطنان من 2 مواطنين بنفس الاسم)')),
  JSON.stringify(rows.map((r) => r.hintAr)));
ok('no bare same-name counts',
  rows.every((r) => !/\(\d+ من \d+ بنفس/.test(r.hintAr)),
  JSON.stringify(rows.map((r) => r.hintAr)));
ok('hints under 12 words', rows.every((r) => words(r.hintAr) < 12));

const eleven = Array.from({ length: 11 }, (_, i) =>
  ({ id: 100 + i, name: 'سامي المغربي' }));
const many = searchEverything('سامي المغربي', 12, { citizens: eleven })
  .filter((r) => r.kind === 'citizen');
ok('eleven total named many-form',
  many.some((r) => r.hintAr.includes('من 11 مواطنًا بنفس الاسم')),
  JSON.stringify(many.map((r) => r.hintAr)));
ok('third place named few-form',
  many.some((r) => r.hintAr.includes('(3 مواطنين من 11 مواطنًا بنفس الاسم)')),
  JSON.stringify(many.map((r) => r.hintAr)));

const src = readFileSync('src/game/globalSearch.ts', 'utf8');
ok('source uses citizen counters',
  src.includes('citizensCountAr(place)') &&
  src.includes('citizensObjectCountAr(total)'));
ok('no bare source ratio', !src.includes('(${place} من ${total} بنفس الاسم)'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
