// V3.1825 — Market tab counts printed bare («السوق (2)»,
// «عروضي (2/20)»); sibling panels name the counted noun via
// offersCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { offersCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1825, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31825-market-tab-offers-count-test.ts'"));

for (const [n, want] of [
  [1, '1 عرض'], [2, '2 عرضان'], [3, '3 عروض'], [11, '11 عرضًا'],
  [20, '20 عرضًا'],
] as const) {
  ok(`offers ${n}`, offersCountAr(n) === want, offersCountAr(n));
  ok(`market tab line under 12 words ${n}`,
    words(`السوق (${offersCountAr(n)})`) < 12);
  ok(`my listings line under 12 words ${n}`,
    words(`عروضي (${offersCountAr(n)} / ${offersCountAr(20)})`) < 12);
}

const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('market tab names counted noun',
  src.includes('({offersCountAr(filteredListings.length)})'));
ok('my listings tab names counted noun',
  src.includes('({offersCountAr(myListings.length)}/{offersCountAr(MAX_LISTINGS_PER_KINGDOM)})'));
ok('no bare market count', !src.includes('({filteredListings.length})'));
ok('no bare my listings count',
  !src.includes('({myListings.length}/{MAX_LISTINGS_PER_KINGDOM})'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
