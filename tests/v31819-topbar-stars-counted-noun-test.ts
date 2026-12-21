// V3.1819 — TopBar kingdom-stars button printed a bare star count
// in its aria-label/title («نجوم المملكة 2.5») while the stars
// panel names the counted noun via starsOrFractionCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { starsOrFractionCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1819, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31819-topbar-stars-counted-noun-test.ts'"));

for (const [n, want] of [
  [1, '1 نجمة'], [2, '2 نجمتان'], [2.5, '2.5 نجمة'], [5, '5 نجوم'],
] as const) {
  ok(`stars counted noun ${n}`, starsOrFractionCountAr(n) === want,
    starsOrFractionCountAr(n));
  const aria = `نجوم المملكة ${starsOrFractionCountAr(n)} — اضغط لحسابها، والسمعة لوحدها`;
  ok(`aria under 12 words ${n}`, words(aria) < 12, aria);
  const title = `نجوم المملكة: ${starsOrFractionCountAr(n)} — تقييم معروض بس (السمعة 50 من 100)`;
  ok(`title under 12 words ${n}`, words(title) < 12, title);
}

const src = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('topbar imports stars helper', src.includes('starsOrFractionCountAr'));
ok('aria names counted stars',
  src.includes('aria-label={`نجوم المملكة ${starsOrFractionCountAr(stars)}'));
ok('title names counted stars',
  src.includes('title={`نجوم المملكة: ${starsOrFractionCountAr(stars)}'));
ok('no bare stars aria/title',
  !src.includes('نجوم المملكة ${stars}') &&
  !src.includes('نجوم المملكة: ${stars}'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
