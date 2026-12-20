// V3.1662 — clothing aggregate/shop counts printed bare with no
// unit: citizens wearing/needing/barefoot, clothing shops, shelf
// and in-transit stock all ended in a naked number, while the
// wardrobe line beside them names «طقم» and the wardrobe cap
// names «أطقم». Name citizens/shops/units everywhere.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createEmptyChainState, normalizeStore } from '../src/game/chains';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1662, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31662-clothing-count-units-test.ts'"));

const T = Date.UTC(2026, 11, 15, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });
const mkCitizen = (
  id: number, age: number, wardrobe: Citizen['wardrobe'],
): Citizen => ({
  ...base.citizens[0], id, birthMonth: MONTH - age, householdId: id,
  wealth: 0, wageSilver: 0, wardrobe,
});
const citizens = [
  mkCitizen(1, 30, {
    outfits: [outfit(25)], current: 0,
    shoes: { band: 0, wear: 50, boughtMonth: 1 },
  }),
  mkCitizen(2, 25, { outfits: [outfit(0)], current: -1, shoes: null }),
  mkCitizen(3, 12, { outfits: [], current: -1, shoes: null }),
];
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const sellingCube = cubes.find((c) => c.owner === 'player')!;
sellingCube.themeId = 'clothing_shop';
sellingCube.privateOwnerId = 1;
const sellingKey = makeSlotKey(sellingCube.id, 0);
const chains = createEmptyChainState();
chains.stores[sellingKey] = normalizeStore({ clothes: 5, shoes: 4 });
chains.jobs = [
  { toKey: sellingKey, resource: 'clothes', amount: 2 },
  { toKey: sellingKey, resource: 'shoes', amount: 1 },
] as typeof chains.jobs;
const state: GameState = {
  ...base, cubes, citizens, chains, prices: createInitialPrices(),
  population: citizens.length, totalMonths: MONTH,
};

const view = citizenClothingPurchaseWearView(state, {
  citizenId: 2, cubeId: sellingCube.id, slot: 0,
  staffedSlots: new Set([sellingKey]),
});
const lines = view.linesAr.flatMap((l) => l.split('\n'));
const has = (s: string) => lines.includes(s);

ok('citizen total names citizens', has('المواطنين 3 مواطنًا'), lines.join(' | '));
ok('wearing outfit names citizens',
  has('لابسين طقم مشترى 1 مواطنًا'), lines.join(' | '));
ok('wearing shoes names citizens',
  has('لابسين حذاء 1 مواطنًا'), lines.join(' | '));
ok('barefoot names citizens', has('حفاة 2 مواطنًا'), lines.join(' | '));
ok('adults name citizens', has('من 15 سنة 2 مواطنًا'), lines.join(' | '));
ok('needing outfit names citizens',
  lines.some((l) => /^محتاجين طقم \d+ مواطنًا$/.test(l)), lines.join(' | '));
ok('needing shoes names citizens',
  lines.some((l) => /^محتاجين حذاء \d+ مواطنًا$/.test(l)), lines.join(' | '));
ok('shop total names shops', has('محلات ملابس 1 محل'), lines.join(' | '));
ok('selling shops name shops',
  has('مشغّل ببائع للشهر 1 محل'), lines.join(' | '));
ok('shelf clothes name units',
  has('على رفوفها ملابس 5 وحدة'), lines.join(' | '));
ok('shelf shoes name units',
  has('على رفوفها أحذية 4 وحدة'), lines.join(' | '));
ok('inbound clothes name units',
  has('في الطريق ملابس 2 وحدة'), lines.join(' | '));
ok('inbound shoes name units',
  has('في الطريق أحذية 1 وحدة'), lines.join(' | '));
ok('this shelf clothes name units',
  has('على رفه ملابس 5 وحدة'), lines.join(' | '));
ok('this shelf shoes name units',
  has('على رفه أحذية 4 وحدة'), lines.join(' | '));
ok('lines under 12 words',
  lines.every((l) => words(l) < 12),
  lines.filter((l) => words(l) >= 12).join(' | '));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
