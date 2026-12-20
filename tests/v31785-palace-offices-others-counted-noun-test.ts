// V3.1785 — palace offices remainder lines printed a fixed
// «آخرون» for every count («و 1 آخرون», «و 2 آخرون»,
// «و 11 آخرون في السجل»), while 1 takes the singular, 2 the
// dual, 3-10 the plural and 11-99 the singular. Now via the
// existing othersCountAr from the countedNounAr family
// (V3.1689), matching mortality/inheritance faces. Display
// only, no number changed.
import { readFileSync } from 'node:fs';
import { othersCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1785, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31785-palace-offices-others-counted-noun-test.ts'"));

ok('others 1 singular', othersCountAr(1) === '1 آخر', othersCountAr(1));
ok('others 2 dual', othersCountAr(2) === '2 آخران', othersCountAr(2));
ok('others 3 plural', othersCountAr(3) === '3 آخرون', othersCountAr(3));
ok('others 11 singular', othersCountAr(11) === '11 آخر', othersCountAr(11));
ok('others 103 plural', othersCountAr(103) === '103 آخرون', othersCountAr(103));

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('no fixed others face remains',
  !/\} آخرون/.test(src), 'fixed آخرون face still present');
ok('all four remainder faces use othersCountAr',
  (src.match(/othersCountAr\(/g) ?? []).length >= 4,
  `${(src.match(/othersCountAr\(/g) ?? []).length} uses`);
ok('cv remainder face', src.includes('و{othersCountAr(activeCvs.length - 30)}'));
ok('housing remainder face', src.includes('و{othersCountAr(housingQueue.length - 30)}'));
ok('eternal remainder face',
  src.includes('و{othersCountAr(remainingEternalCount)} في السجل'));
ok('departure remainder face',
  src.includes('و{othersCountAr(remainingDepartureCount)} في سجل المغادرين'));

for (const line of [
  `و${othersCountAr(1)}`, `و${othersCountAr(2)} في السجل`,
  `و${othersCountAr(11)} في سجل المغادرين`,
]) ok(`line under 12 words: ${line}`, words(line) < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
