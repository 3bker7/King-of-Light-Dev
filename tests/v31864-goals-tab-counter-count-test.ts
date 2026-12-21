// V3.1864 — goals tab counters printed a bare ratio («2/3»)
// while sibling goal faces in the same panel name goals; the
// denominator after «من» also used the nominative dual
// («من 2 هدفان»). Display only.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1864, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31864-goals-tab-counter-count-test.ts'"));

const goalsObjectCountAr = (countNoun as Record<string, unknown>)
  .goalsObjectCountAr as ((n: number) => string) | undefined;
ok('goals object helper exists', typeof goalsObjectCountAr === 'function');
if (goalsObjectCountAr) {
  ok('one goal named', goalsObjectCountAr(1) === '1 هدف', goalsObjectCountAr(1));
  ok('dual oblique after min', goalsObjectCountAr(2) === '2 هدفين', goalsObjectCountAr(2));
  ok('few goals named', goalsObjectCountAr(3) === '3 أهداف', goalsObjectCountAr(3));
  ok('many goals named', goalsObjectCountAr(11) === '11 هدفًا', goalsObjectCountAr(11));
  ok('tab counter line under 12 words',
    words(`مستلم 2 هدفان من ${goalsObjectCountAr(11)}`) < 12);
}

const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('tab counter names goals',
  obj.includes('{goalsCountAr(done)} من {goalsObjectCountAr(cards.length)}'));
ok('no bare tab ratio', !obj.includes('{done}/{cards.length}'));
ok('daily denominator oblique',
  obj.includes('من {goalsObjectCountAr(dailyCards.length)}'));
ok('header denominator oblique',
  obj.includes('من {goalsObjectCountAr(currentObjectives.length)}'));
ok('tab summary denominator oblique',
  obj.includes('من {goalsObjectCountAr(tabCards.length)}'));
ok('no nominative denominator left',
  !/من \{goalsCountAr\(/.test(obj));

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
