// V3.2026 — the clothing aggregate header printed a fixed
// oblique plural «المواطنين» before every citizen total
// («المواطنين 1 مواطن», «المواطنين 2 مواطنان»), while counted
// headers beside it agree through countedVerbAr
// (V3.2013–V3.2025). Now the header agrees («المواطن 1 مواطن»,
// «المواطنان 2 مواطنان», nominative plural «المواطنون» kept at
// zero and three, singular at eleven). Display only; no
// clothing rule or frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2026, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32026-clothing-citizens-header-agreement-test.ts'"));

const MONTH = 100;
const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
const outfit = { palette: 0, style: 0, band: 0 as const, wear: 25, boughtMonth: 1 };
const shoes = { band: 0, wear: 50, boughtMonth: 1 };
const mkCitizen = (id: number): Citizen => ({
  ...base.citizens[0], id, birthMonth: MONTH - 30, householdId: id,
  wealth: 0, wageSilver: 0,
  wardrobe: { outfits: [outfit], current: 0, shoes },
});
const headerFor = (n: number) => {
  const citizens = Array.from({ length: n }, (_, i) => mkCitizen(i + 1));
  const state: GameState = {
    ...base, citizens, population: citizens.length, totalMonths: MONTH,
  };
  const view = citizenClothingPurchaseWearView(state,
    { staffedSlots: new Set() });
  return view.linesAr.flatMap((l) => l.split('\n'));
};

const cases: Array<[number, string]> = [
  [0, 'المواطنون 0 مواطن'],
  [1, 'المواطن 1 مواطن'],
  [2, 'المواطنان 2 مواطنان'],
  [3, 'المواطنون 3 مواطنين'],
  [11, 'المواطن 11 مواطنًا'],
];
for (const [n, header] of cases) {
  const lines = headerFor(n);
  ok(`citizens header agrees at ${n}`, lines.includes(header),
    lines.join(' | '));
  ok(`lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/clothingView.ts', 'utf8');
ok('source uses agreeing citizens header',
  src.includes("countedVerbAr(citizens.length, 'المواطن', 'المواطنان', 'المواطنون')"));
ok('no fixed oblique citizens header left',
  !src.includes('`المواطنين ${citizensCountAr(citizens.length)}`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32026 OK ${pass}/${pass}` : `v32026 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
