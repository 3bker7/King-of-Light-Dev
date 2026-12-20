// V3.1692 — clothing face printed the 11-99 counted form for
// every count: «5 مواطنًا», «3 محل», «5 وحدة», «5 طقمًا», while
// Arabic 3-10 takes the plural («5 مواطنين», «3 محلات»,
// «5 وحدات», «5 أطقم») via the V3.1689 countedNounAr helper.
// 1, 2 and 11+ keep their correct forms. Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1692, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31692-clothing-counted-noun-test.ts'"));

const src = readFileSync('src/game/clothingView.ts', 'utf8');
ok('no fixed counted form left',
  !/\}\s*(مواطنًا|وحدة|محل|طقمًا|حذاءً)(?![\p{L}])/u.test(src));

const T = Date.UTC(2026, 11, 20, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });
const shoes = { band: 0, wear: 50, boughtMonth: 1 };
const mkCitizen = (
  id: number, age: number, wardrobe: Citizen['wardrobe'],
): Citizen => ({
  ...base.citizens[0], id, birthMonth: MONTH - age, householdId: id,
  wealth: 0, wageSilver: 0, wardrobe,
});
const citizens = [
  mkCitizen(1, 30, { outfits: [outfit(25)], current: 0, shoes }),
  mkCitizen(2, 25, { outfits: [outfit(25)], current: 0, shoes }),
  mkCitizen(3, 22, { outfits: [outfit(25)], current: 0, shoes }),
  mkCitizen(4, 20, {
    outfits: [outfit(0), outfit(0), outfit(0)], current: -1, shoes,
  }),
  mkCitizen(5, 18, { outfits: [], current: -1, shoes: null }),
  mkCitizen(6, 19, { outfits: [], current: -1, shoes }),
];
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const shopCubes = cubes.filter((c) => c.owner === 'player').slice(0, 3);
for (const cube of shopCubes) cube.themeId = 'clothing_shop';
const shopKeys = shopCubes.map((c) => makeSlotKey(c.id, 0));
const chains = createEmptyChainState();
chains.stores[shopKeys[0]] = normalizeStore({ clothes: 5, shoes: 4 });
chains.jobs = [
  { toKey: shopKeys[0], resource: 'clothes', amount: 3 },
  { toKey: shopKeys[0], resource: 'shoes', amount: 2 },
] as typeof chains.jobs;
chains.totals.clothesSoldToCitizens = 5;
chains.totals.shoesSoldToCitizens = 3;
const state: GameState = {
  ...base, cubes, citizens, chains, prices: createInitialPrices(),
  population: citizens.length, totalMonths: MONTH,
};

const view = citizenClothingPurchaseWearView(state, {
  citizenId: 4, cubeId: shopCubes[0].id, slot: 0,
  staffedSlots: new Set(shopKeys),
});
const lines = view.linesAr.flatMap((l) => l.split('\n'));
const has = (s: string) => lines.includes(s);

ok('citizen total 6 plural', has('المواطنين 6 مواطنين'), lines.join(' | '));
ok('wearing outfit 3 plural',
  has('لابسين طقم مشترى 3 مواطنين'), lines.join(' | '));
ok('wearing shoes 5 plural', has('لابسين حذاء 5 مواطنين'), lines.join(' | '));
ok('barefoot 1 singular', has('حفاة 1 مواطن'), lines.join(' | '));
ok('adults 6 plural', has('من 15 سنة 6 مواطنين'), lines.join(' | '));
ok('needing outfit 2 dual', has('محتاجين طقم 2 مواطنان'), lines.join(' | '));
ok('needing shoes 1 singular', has('محتاجين حذاء 1 مواطن'), lines.join(' | '));
ok('shop total 3 plural', has('محلات ملابس 3 محلات'), lines.join(' | '));
ok('selling shops 3 plural',
  has('مشغّل ببائع للشهر 3 محلات'), lines.join(' | '));
ok('shelf clothes 5 plural',
  has('على رفوفها ملابس 5 وحدات'), lines.join(' | '));
ok('shelf shoes 4 plural',
  has('على رفوفها أحذية 4 وحدات'), lines.join(' | '));
ok('inbound clothes 3 plural',
  has('في الطريق ملابس 3 وحدات'), lines.join(' | '));
ok('inbound shoes 2 dual',
  has('في الطريق أحذية 2 وحدتان'), lines.join(' | '));
ok('this shelf clothes 5 plural',
  has('على رفه ملابس 5 وحدات'), lines.join(' | '));
ok('this shelf shoes 4 plural',
  has('على رفه أحذية 4 وحدات'), lines.join(' | '));
ok('sold outfits/shoes plural',
  has('اتباع بالمملكة: 5 أطقم و3 أحذية'), lines.join(' | '));
ok('wardrobe spare 3 plural',
  has('في خزانته 3 أطقم صالحة'), lines.join(' | '));
ok('lines under 12 words',
  lines.every((l) => words(l) < 12),
  lines.filter((l) => words(l) >= 12).join(' | '));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
