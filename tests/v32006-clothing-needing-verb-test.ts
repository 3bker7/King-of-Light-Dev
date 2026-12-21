// V3.2006 — clothing aggregate lines printed the fixed plural
// «محتاجين» for every needing count: one citizen read
// «محتاجين حذاء 1 مواطن» and two read «محتاجين طقم 2 مواطنان»,
// while sibling counted lines agree with their count. The verb
// now agrees via countedVerbAr: «محتاج» at one and eleven,
// «محتاجان» at two, plural kept at zero and three. Display
// only; no clothing rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import type { Citizen, GameState } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2006, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32006-clothing-needing-verb-test.ts'"));

const MONTH = 100;
const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const outfit = { palette: 0, style: 0, band: 0 as const, wear: 25, boughtMonth: 1 };
const shoes = { band: 0, wear: 50, boughtMonth: 1 };
const mkCitizen = (id: number, needOutfit: boolean, needShoes: boolean): Citizen => ({
  ...base.citizens[0], id, birthMonth: MONTH - 30, householdId: id,
  wealth: 0, wageSilver: 0,
  wardrobe: {
    outfits: needOutfit ? [] : [outfit],
    current: needOutfit ? -1 : 0,
    shoes: needShoes ? null : shoes,
  },
});
const viewFor = (needOutfit: number, needShoes: number) => {
  const total = Math.max(needOutfit, needShoes);
  const citizens = Array.from({ length: total }, (_, i) =>
    mkCitizen(i + 1, i < needOutfit, i < needShoes));
  const state: GameState = {
    ...base, citizens, population: citizens.length, totalMonths: MONTH,
  };
  return citizenClothingPurchaseWearView(state, { staffedSlots: new Set() });
};

const cases: Array<[number, string, string]> = [
  [0, 'محتاجين طقم 0 مواطن', 'محتاجين حذاء 0 مواطن'],
  [1, 'محتاج طقم 1 مواطن', 'محتاج حذاء 1 مواطن'],
  [2, 'محتاجان طقم 2 مواطنان', 'محتاجان حذاء 2 مواطنان'],
  [3, 'محتاجين طقم 3 مواطنين', 'محتاجين حذاء 3 مواطنين'],
  [11, 'محتاج طقم 11 مواطنًا', 'محتاج حذاء 11 مواطنًا'],
];
for (const [n, outfitLine, shoesLine] of cases) {
  const view = viewFor(n, n);
  const lines = view.linesAr.flatMap((l) => l.split('\n'));
  ok(`needing counts are ${n}`,
    view.needingOutfitCount === n && view.needingShoesCount === n,
    `${view.needingOutfitCount}/${view.needingShoesCount}`);
  ok(`needing verb agrees at ${n}`,
    lines.includes(outfitLine) && lines.includes(shoesLine),
    lines.join(' | '));
  ok(`lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/clothingView.ts', 'utf8');
ok('no fixed plural needing verb left',
  !src.includes('`محتاجين طقم') && !src.includes('`محتاجين حذاء'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32006 OK ${pass}/${pass}` : `v32006 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
