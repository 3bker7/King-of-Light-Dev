// V3.2043 — clothing aggregate shop lines printed fixed plural
// header «محلات ملابس 1 محل» / «2 محلان» / «11 محلًا» and fixed
// singular adjective «مشغّل ببائع للشهر 2 محلان» / «3 محلات»,
// with a local shopsCountAr printing the numeral before the dual,
// while counted headers agree via countedVerbAr (V3.2013–V3.2042)
// and the shared shopsCountAr drops the dual numeral (V3.1968).
// Display only; no shop, clothing or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createEmptyChainState, normalizeStore } from '../src/game/chains';
import { countedVerbAr, shopsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { createSeededRng } from '../src/game/rng';
import type { GameState } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2043, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32043-clothing-shops-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'محل ملابس', 'محلا ملابس', 'محلات ملابس')} ${shopsCountAr(n)}`;
const selling = (n: number) =>
  `${countedVerbAr(n, 'مشغّل', 'مشغّلان', 'مشغّلة')} ببائع للشهر ${shopsCountAr(n)}`;
ok('header forms 0/1/2/3/11',
  header(0) === 'محلات ملابس 0 محل'
  && header(1) === 'محل ملابس 1 محل'
  && header(2) === 'محلا ملابس محلان'
  && header(3) === 'محلات ملابس 3 محلات'
  && header(11) === 'محل ملابس 11 محلًا',
  [0, 1, 2, 3, 11].map(header).join(' // '));
ok('selling forms 0/1/2/3/11',
  selling(0) === 'مشغّلة ببائع للشهر 0 محل'
  && selling(1) === 'مشغّل ببائع للشهر 1 محل'
  && selling(2) === 'مشغّلان ببائع للشهر محلان'
  && selling(3) === 'مشغّلة ببائع للشهر 3 محلات'
  && selling(11) === 'مشغّل ببائع للشهر 11 محلًا',
  [0, 1, 2, 3, 11].map(selling).join(' // '));

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
const linesFor = (shops: number): string[] => {
  const cubes = base.cubes.map((c, i) => ({
    ...c,
    themeId: i < shops ? 'clothing_shop' as never : null,
    secondThemeId: null, degraded: false, privateOwnerId: null,
    owner: 'player' as never,
  }));
  const keys = cubes.slice(0, shops).map((c) => makeSlotKey(c.id, 0));
  const chains = createEmptyChainState();
  for (const k of keys) chains.stores[k] = normalizeStore({ clothes: 5, shoes: 4 });
  const state: GameState = { ...base, cubes, chains } as GameState;
  const view = citizenClothingPurchaseWearView(state, {
    staffedSlots: new Set(keys),
  });
  return view.linesAr.flatMap((l) => l.split('\n'));
};

for (const n of [0, 1, 2, 3, 11]) {
  const lines = linesFor(n);
  ok(`clothing shops header agrees at ${n}`,
    lines.includes(header(n)), lines.join(' | '));
  ok(`clothing selling line agrees at ${n}`,
    lines.includes(selling(n)), lines.join(' | '));
  ok(`clothing shop lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}

const src = readFileSync('src/game/clothingView.ts', 'utf8');
ok('source counts shops header',
  src.includes(
    "countedVerbAr(clothingShopCount, 'محل ملابس', 'محلا ملابس', 'محلات ملابس')"));
ok('source counts selling adjective',
  src.includes(
    "countedVerbAr(sellingShopCount, 'مشغّل', 'مشغّلان', 'مشغّلة')"));
ok('no local numeral-dual shops helper left',
  !src.includes('const shopsCountAr')
  && !src.includes('محلات ملابس ${shopsCountAr(clothingShopCount)}')
  && !src.includes('مشغّل ببائع للشهر ${shopsCountAr(sellingShopCount)}'));

let sim: any = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32043 OK ${pass}/${pass}` : `v32043 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
