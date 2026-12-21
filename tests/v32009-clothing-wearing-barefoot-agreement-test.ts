// V3.2009 — clothing aggregate lines printed fixed plurals
// «لابسين»/«حفاة» for every wearing/barefoot count: one citizen
// read «لابسين طقم مشترى 1 مواطن» and two read «حفاة 2 مواطنان»,
// while sibling counted lines agree with their count. The
// predicates now agree via countedVerbAr: «لابس»/«حافي» at one
// and eleven, «لابسان»/«حافيان» at two, plural kept at zero
// and three. Display only; no clothing rule or frozen-economy
// number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2009, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32009-clothing-wearing-barefoot-agreement-test.ts'"));

const MONTH = 100;
const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const outfit = { palette: 0, style: 0, band: 0 as const, wear: 25, boughtMonth: 1 };
const shoes = { band: 0, wear: 50, boughtMonth: 1 };
const mkCitizen = (id: number, dressed: boolean, shod: boolean): Citizen => ({
  ...base.citizens[0], id, birthMonth: MONTH - 30, householdId: id,
  wealth: 0, wageSilver: 0,
  wardrobe: {
    outfits: dressed ? [outfit] : [],
    current: dressed ? 0 : -1,
    shoes: shod ? shoes : null,
  },
});
const viewFor = (citizens: Citizen[]) => {
  const state: GameState = {
    ...base, citizens, population: citizens.length, totalMonths: MONTH,
  };
  return citizenClothingPurchaseWearView(state, { staffedSlots: new Set() });
};

// All dressed and shod: wearing counts move, barefoot stays zero.
const dressedCases: Array<[number, string, string]> = [
  [1, 'لابس طقم مشترى 1 مواطن', 'لابس حذاء 1 مواطن'],
  [2, 'لابسان طقم مشترى 2 مواطنان', 'لابسان حذاء 2 مواطنان'],
  [3, 'لابسين طقم مشترى 3 مواطنين', 'لابسين حذاء 3 مواطنين'],
  [11, 'لابس طقم مشترى 11 مواطنًا', 'لابس حذاء 11 مواطنًا'],
];
for (const [n, outfitLine, shoesLine] of dressedCases) {
  const view = viewFor(Array.from({ length: n }, (_, i) =>
    mkCitizen(i + 1, true, true)));
  const lines = view.linesAr.flatMap((l) => l.split('\n'));
  ok(`wearing counts are ${n}`,
    view.wearingOutfitCount === n && view.wearingShoesCount === n,
    `${view.wearingOutfitCount}/${view.wearingShoesCount}`);
  ok(`wearing predicate agrees at ${n}`,
    lines.includes(outfitLine) && lines.includes(shoesLine),
    lines.join(' | '));
  ok(`barefoot zero keeps plural at ${n}`,
    lines.includes('حفاة 0 مواطن'), lines.join(' | '));
  ok(`lines under 12 words dressed ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

// All barefoot: barefoot count moves, wearing shoes stays zero.
const barefootCases: Array<[number, string]> = [
  [1, 'حافي 1 مواطن'],
  [2, 'حافيان 2 مواطنان'],
  [3, 'حفاة 3 مواطنين'],
  [11, 'حافي 11 مواطنًا'],
];
for (const [n, barefootLine] of barefootCases) {
  const view = viewFor(Array.from({ length: n }, (_, i) =>
    mkCitizen(i + 1, true, false)));
  const lines = view.linesAr.flatMap((l) => l.split('\n'));
  ok(`barefoot count is ${n}`,
    view.wearingShoesCount === 0 && view.barefootCount === n,
    `${view.wearingShoesCount}/${view.barefootCount}`);
  ok(`barefoot predicate agrees at ${n}`,
    lines.includes(barefootLine), lines.join(' | '));
  ok(`wearing shoes zero keeps plural at ${n}`,
    lines.includes('لابسين حذاء 0 مواطن'), lines.join(' | '));
  ok(`lines under 12 words barefoot ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/clothingView.ts', 'utf8');
ok('no fixed plural wearing/barefoot predicate left',
  !src.includes('`لابسين طقم') && !src.includes('`لابسين حذاء') &&
  !src.includes('`حفاة ${'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32009 OK ${pass}/${pass}` : `v32009 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
