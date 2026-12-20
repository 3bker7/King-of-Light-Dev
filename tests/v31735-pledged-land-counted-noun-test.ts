// V3.1735 — bank pledged-land sale fax/toast printed one fixed
// counted form for every count: «بيعت 3 أرض مرهونة», «بيعت 2 أرض
// مرهونة», while the counted noun 3-10 takes the plural and 2 the
// dual with its adjective. Now via pledgedLandsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { pledgedLandsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1735, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31735-pledged-land-counted-noun-test.ts'"));

ok('pledged land forms',
  pledgedLandsCountAr(1) === '1 أرض مرهونة'
  && pledgedLandsCountAr(2) === '2 أرضان مرهونتان'
  && pledgedLandsCountAr(3) === '3 أراضٍ مرهونة'
  && pledgedLandsCountAr(10) === '10 أراضٍ مرهونة'
  && pledgedLandsCountAr(11) === '11 أرضًا مرهونة'
  && pledgedLandsCountAr(30) === '30 أرضًا مرهونة');

for (const n of [1, 2, 3, 11]) {
  ok(`sale line ${n} under 12 words`,
    words(`بيعت ${pledgedLandsCountAr(n)} مرهونة بقيمة الأرض والمبنى`) < 12);
}

const bankSrc = readFileSync('src/game/bank.ts', 'utf8');
ok('no fixed pledged-land form left in bank face',
  !bankSrc.includes('${soldCount} أرض مرهونة'));
ok('all four sale lines use the helper',
  bankSrc.split('pledgedLandsCountAr(soldCount)').length - 1 === 4,
  String(bankSrc.split('pledgedLandsCountAr(soldCount)').length - 1));

let state = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
