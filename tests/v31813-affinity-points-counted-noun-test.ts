// V3.1813 — the conversation affinity change on the citizen
// card printed a bare signed number («تقاربت العلاقة بعد هذا
// الحديث (+2)», «تباعدت العلاقة بعد هذا الحديث (-3)») with no
// unit, while the mood face on the same card names its points
// («+2 نقطتان»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { pointsCountAr } from '../src/game/countNounAr';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1813, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31813-affinity-points-counted-noun-test.ts'"));

// The points helper the card already imports for its mood face.
ok('points 1 singular', pointsCountAr(1) === '1 نقطة', pointsCountAr(1));
ok('points 2 dual', pointsCountAr(2) === '2 نقطتان', pointsCountAr(2));
ok('points 3 plural', pointsCountAr(3) === '3 نقاط', pointsCountAr(3));
ok('points 6 plural', pointsCountAr(6) === '6 نقاط', pointsCountAr(6));

// Both affinity faces name the points, sign kept, magnitude only.
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('closer face names points',
  card.includes('تقاربت العلاقة بعد هذا الحديث (+${pointsCountAr(record.affinityDelta)})'));
ok('farther face names points',
  card.includes('تباعدت العلاقة بعد هذا الحديث (-${pointsCountAr(Math.abs(record.affinityDelta))})'));
ok('no bare closer delta',
  !card.includes('تقاربت العلاقة بعد هذا الحديث (+${record.affinityDelta})'));
ok('no bare farther delta',
  !card.includes('تباعدت العلاقة بعد هذا الحديث (${record.affinityDelta})'));

for (const line of [
  `تقاربت العلاقة بعد هذا الحديث (+${pointsCountAr(2)})`,
  `تباعدت العلاقة بعد هذا الحديث (-${pointsCountAr(3)})`,
]) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
