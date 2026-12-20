// V3.1751 — wardrobe wear faces printed a fixed counted noun for
// every remaining-months count: «يهتري بعد 2 شهر» and «يهتري بعد
// 3 شهر» on the outfit and shoes lines, while 2 takes the genitive
// dual after بعد and 3-10 the plural. Now via sinceMonthsCountAr
// (V3.1689 family). Display only; wear rates unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, CitizenWardrobe } from '../src/game/types';
import { citizenClothingView } from '../src/game/wardrobe';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1751, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31751-wardrobe-wear-months-counted-noun-test.ts'"));

const citizen = (wardrobe?: CitizenWardrobe): Citizen =>
  ({ id: 7, wardrobe } as Citizen);
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });

// wear 25/month, max 100: wear 75 -> 1 month, 50 -> 2, 25 -> 3, 0 -> 4.
const view = (wear: number) => citizenClothingView(citizen({
  outfits: [outfit(wear)], current: 0,
  shoes: { band: 0, wear, boughtMonth: 1 },
}));
ok('one month singular', view(75).outfitAr.includes('يهتري بعد 1 شهر'),
  view(75).outfitAr);
ok('two months genitive dual outfit',
  view(50).outfitAr.includes('يهتري بعد 2 شهرين'), view(50).outfitAr);
ok('three months plural outfit',
  view(25).outfitAr.includes('يهتري بعد 3 أشهر'), view(25).outfitAr);
ok('four months plural outfit',
  view(0).outfitAr.includes('يهتري بعد 4 أشهر'), view(0).outfitAr);
ok('two months genitive dual shoes',
  view(50).shoesAr.includes('يهتري بعد 2 شهرين لبس'), view(50).shoesAr);
ok('three months plural shoes',
  view(25).shoesAr.includes('يهتري بعد 3 أشهر لبس'), view(25).shoesAr);
ok('lines under 12 words',
  [view(50).outfitAr, view(25).shoesAr]
    .every((s) => s.split('\n').every((l) => words(l) < 12)),
  view(50).outfitAr);

const src = readFileSync('src/game/wardrobe.ts', 'utf8');
ok('wear months counted in source',
  !src.includes('} شهر') && src.includes('sinceMonthsCountAr('));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
