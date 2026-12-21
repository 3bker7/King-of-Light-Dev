// V3.1843 — TopBar level badge aria/title printed XP progress
// as a bare ratio («2/100 للمستوى التالي») with no counted
// noun, while sibling counted faces name theirs. Name both
// amounts via the existing pointsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { pointsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1843, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31843-topbar-xp-points-count-test.ts'"));

const cases: Array<[number, string]> = [
  [1, '1 نقطة'], [2, '2 نقطتان'], [3, '3 نقاط'],
  [11, '11 نقطة'], [100, '100 نقطة'],
];
for (const [n, want] of cases) {
  ok(`points ${n}`, pointsCountAr(n) === want, pointsCountAr(n));
}
const label = `مملكة 1 · خبرة 1 — ${pointsCountAr(2)} من ${pointsCountAr(100)} للمستوى التالي`;
ok('label named', label === 'مملكة 1 · خبرة 1 — 2 نقطتان من 100 نقطة للمستوى التالي', label);
ok('label under 12 words', words(label) < 12, label);
ok('label no bare ratio', !label.includes('2/100'), label);

const src = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('source clean bare xp ratio', !src.includes('${playerXp}/${xpNeeded}'));
ok('helper used playerXp', src.includes('pointsCountAr(playerXp)'));
ok('helper used xpNeeded', src.includes('pointsCountAr(xpNeeded)'));
ok('aria and title both named',
  (src.match(/pointsCountAr\(playerXp\)/g) ?? []).length >= 2 &&
  (src.match(/pointsCountAr\(xpNeeded\)/g) ?? []).length >= 2);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
