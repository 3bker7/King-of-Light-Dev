// V3.1736 — marriage office face printed fixed counted forms:
// «1 رجال و2 نساء», «3 زوج ممكن», while 1 takes singular, 2 the
// dual, 3-10 plural, 11-99 accusative singular. Now via
// menCountAr/womenCountAr/possiblePairsCountAr/contractsCountAr.
// Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1736, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31736-marriage-counted-noun-test.ts'"));

const helpers = await import('../src/game/countNounAr') as Record<string, unknown>;
const men = helpers.menCountAr as ((n: number) => string) | undefined;
const women = helpers.womenCountAr as ((n: number) => string) | undefined;
const pairs = helpers.possiblePairsCountAr as ((n: number) => string) | undefined;

ok('men forms', !!men
  && men(1) === '1 رجل' && men(2) === '2 رجلان'
  && men(3) === '3 رجال' && men(11) === '11 رجلًا',
  men ? [1, 2, 3, 11].map(men).join(' / ') : 'helper missing');
ok('women forms', !!women
  && women(1) === '1 امرأة' && women(2) === '2 امرأتان'
  && women(3) === '3 نساء' && women(11) === '11 امرأة',
  women ? [1, 2, 3, 11].map(women).join(' / ') : 'helper missing');
ok('possible pair forms', !!pairs
  && pairs(1) === '1 زوج ممكن' && pairs(2) === '2 زوجان ممكنان'
  && pairs(3) === '3 أزواج ممكنة' && pairs(11) === '11 زوجًا ممكنًا',
  pairs ? [1, 2, 3, 11].map(pairs).join(' / ') : 'helper missing');

if (men && women && pairs) {
  for (const n of [1, 2, 3, 11]) {
    ok(`singles line ${n} under 12 words`,
      words(`عزاب بالغون ${n} مواطنين (${men(n)} و${women(n)})`) < 12);
    ok(`pairs line ${n} under 12 words`,
      words(`لهم شريك ممكن ${n} مواطنين من ${pairs(n)}.`) < 12);
  }
}

const src = readFileSync('src/game/marriageOffice.ts', 'utf8');
ok('no fixed men/women form left',
  !src.includes('${males.length} رجال') && !src.includes('${females.length} نساء'));
ok('no fixed pair form left', !src.includes('${possiblePairs} زوج ممكن'));
ok('face uses counted helpers',
  src.includes('menCountAr(males.length)')
  && src.includes('womenCountAr(females.length)')
  && src.includes('possiblePairsObjectCountAr(possiblePairs)')
  && src.includes('contractsCountAr(MAX_MARRIAGES_PER_MONTH)'));

let state = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
