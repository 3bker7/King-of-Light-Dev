// V3.1742 — away-report lines printed a fixed counted noun
// for every count: «عادت 3 وحدة خبز», «وصل 3 مسافر
// بتأشيرة» (and its gameState toast twin), while 3-10
// takes the plural, 2 the dual and 11-99 accusative
// singular. Now via unitsCountAr/travelersCountAr
// (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1742, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31742-away-traveler-unit-counted-noun-test.ts'"));

const travelersCountAr = (countNoun as any).travelersCountAr as
  ((n: number) => string) | undefined;
ok('traveler helper exists', typeof travelersCountAr === 'function');
if (travelersCountAr) {
  ok('traveler forms',
    travelersCountAr(1) === '1 مسافر'
    && travelersCountAr(2) === '2 مسافران'
    && travelersCountAr(3) === '3 مسافرين'
    && travelersCountAr(11) === '11 مسافرًا',
    [1, 2, 3, 11].map(travelersCountAr).join(' / '));
}
ok('unit forms',
  countNoun.unitsCountAr(2) === '2 وحدتان'
  && countNoun.unitsCountAr(3) === '3 وحدات'
  && countNoun.unitsCountAr(11) === '11 وحدة');

const app = readFileSync('src/App.tsx', 'utf8');
ok('away unit line counted',
  app.includes('unitsCountAr(item.qty)')
  && !app.includes('${item.qty} وحدة'));
ok('away traveler line counted',
  app.includes('travelersCountAr(arrivedVisas.length)')
  && !app.includes('${arrivedVisas.length} مسافر'));
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('visa toast twin counted',
  gs.includes('travelersCountAr(arr.addedCount)')
  && !gs.includes('${arr.addedCount} مسافر'));

for (const line of [
  'عادت 3 وحدات خبز من عرض منتهي في السوق العالمي',
  'وصل 3 مسافرين بتأشيرة من الممالك المجاورة',
  'وصل 2 مسافران بتأشيرة إلى مملكتك',
]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

let state = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
