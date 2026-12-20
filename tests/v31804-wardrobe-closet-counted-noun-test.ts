// V3.1804 — citizen clothing face printed the closet size bare
// («خزانته 2») and a fixed worn-out adjective («منها 2 مهتري»),
// while sibling faces name outfitSetsCountAr. Display only.
import { readFileSync } from 'node:fs';
import {
  outfitSetsCountAr,
  wornOutOutfitsCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { citizenClothingView } from '../src/game/wardrobe';
import type { Citizen, CitizenWardrobe } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1804, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31804-wardrobe-closet-counted-noun-test.ts'"));

ok('one set singular', outfitSetsCountAr(1) === '1 طقم', outfitSetsCountAr(1));
ok('two sets dual', outfitSetsCountAr(2) === '2 طقمان', outfitSetsCountAr(2));
ok('three sets plural', outfitSetsCountAr(3) === '3 أطقم', outfitSetsCountAr(3));
ok('one worn-out singular',
  wornOutOutfitsCountAr(1) === '1 مهتري', wornOutOutfitsCountAr(1));
ok('two worn-out dual',
  wornOutOutfitsCountAr(2) === '2 مهتريان', wornOutOutfitsCountAr(2));
ok('three worn-out plural',
  wornOutOutfitsCountAr(3) === '3 مهترية', wornOutOutfitsCountAr(3));
ok('eleven worn-out singular accusative',
  wornOutOutfitsCountAr(11) === '11 مهتريًا', wornOutOutfitsCountAr(11));

const citizen = (wardrobe?: CitizenWardrobe): Citizen =>
  ({ id: 7, wardrobe } as Citizen);
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });

// Closet of two, one worn out (the v3303 shape).
const two = citizenClothingView(citizen({
  outfits: [outfit(100), outfit(25)], current: 1, shoes: null,
}));
ok('closet two named dual',
  two.outfitAr.includes('خزانته 2 طقمان'), two.outfitAr);
ok('worn-out one named',
  two.outfitAr.includes('منها 1 مهتري'), two.outfitAr);

// Closet of four, three worn out.
const four = citizenClothingView(citizen({
  outfits: [outfit(100), outfit(100), outfit(100), outfit(25)],
  current: 3, shoes: null,
}));
ok('closet four named plural',
  four.outfitAr.includes('خزانته 4 أطقم'), four.outfitAr);
ok('worn-out three named plural',
  four.outfitAr.includes('منها 3 مهترية'), four.outfitAr);

// Closet of three, two worn out.
const three = citizenClothingView(citizen({
  outfits: [outfit(100), outfit(100), outfit(25)], current: 2, shoes: null,
}));
ok('closet three named plural',
  three.outfitAr.includes('خزانته 3 أطقم'), three.outfitAr);
ok('worn-out two named dual',
  three.outfitAr.includes('منها 2 مهتريان'), three.outfitAr);

// Closet of one, none worn out: no worn-out tail.
const one = citizenClothingView(citizen({
  outfits: [outfit(25)], current: 0, shoes: null,
}));
ok('closet one named singular',
  one.outfitAr.includes('خزانته 1 طقم'), one.outfitAr);
ok('no worn-out tail at zero', !one.outfitAr.includes('منها'), one.outfitAr);

const src = readFileSync('src/game/wardrobe.ts', 'utf8');
ok('no bare closet count', !src.includes('خزانته ${ownedOutfitCount}'));
ok('no fixed worn-out adjective',
  !src.includes('${wornOutOutfitCount} مهتري'));

for (const view of [two, four, three, one]) {
  for (const part of view.outfitAr.split('\n')) {
    ok('line under 12 words', words(part) < 12, part);
  }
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
