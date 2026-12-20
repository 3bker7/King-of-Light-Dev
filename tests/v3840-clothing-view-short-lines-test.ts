// V3.840 — clothing view aggregate/shop/citizen facts were joined
// into visual lines past احمد's under-12 law (2026-12-17); Instinct
// read the aggregate line literally on V3.650.
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createEmptyChainState, normalizeStore } from '../src/game/chains';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState } from '../src/game/gameState';
import { derivedClothingPrice } from '../src/game/pricing';
import { makeSlotKey } from '../src/game/production';
import { createSeededRng } from '../src/game/rng';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const visual = (lines: string[]) => lines.flatMap((l) => l.split('\n'));

const T = Date.UTC(2026, 11, 15, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const prices = createInitialPrices();
const outfitPrice = derivedClothingPrice(prices);
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });
const mkCitizen = (
  id: number, age: number, wardrobe: Citizen['wardrobe'],
  wealth = 0, wageSilver = 0,
): Citizen => ({
  ...base.citizens[0], id, birthMonth: MONTH - age, householdId: id,
  wealth, wageSilver, wardrobe,
});
const purse2 = outfitPrice + 15 * 100 - 1;
const citizens = [
  mkCitizen(1, 30, {
    outfits: [outfit(25)], current: 0,
    shoes: { band: 0, wear: 50, boughtMonth: 1 },
  }),
  mkCitizen(2, 25, {
    outfits: [outfit(0)], current: -1, shoes: null,
  }, Math.floor(purse2 / 100), purse2 % 100),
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
  ...base, cubes, citizens, chains, prices,
  population: citizens.length, totalMonths: MONTH,
  privateAds: [{
    ownerId: 2, wage: 3, filledBy: 1, unpaidWage: 2,
  } as GameState['privateAds'][number]],
};

const view = citizenClothingPurchaseWearView(state, {
  citizenId: 2, cubeId: sellingCube.id, slot: 0,
  staffedSlots: new Set([sellingKey]),
});
const lines = visual(view.linesAr);
check('every clothing visual line under 12 words',
  lines.every((l) => words(l) < 12),
  lines.filter((l) => words(l) >= 12).join(' | '));
check('aggregate facts own lines',
  lines.includes('المواطنين 3 مواطنين') &&
  lines.includes('لابسين طقم مشترى 1 مواطن') &&
  lines.includes('حفاة 2 مواطنان') &&
  lines.some((l) => l.startsWith('محتاجين طقم')) &&
  lines.some((l) => l.startsWith('محتاجين حذاء')),
  lines.join(' | '));
check('shop facts own lines',
  lines.includes('محلات ملابس 1 محل') &&
  lines.includes('على رفوفها ملابس 5 وحدات') &&
  lines.includes('في الطريق ملابس 2 وحدتان') &&
  lines.includes('المحل ده مشغّل ببائع') &&
  lines.includes('على رفه أحذية 4 وحدات') &&
  lines.includes('ثمن بيعه لصاحبه المواطن'),
  lines.join(' | '));
check('citizen facts own lines',
  lines.includes('المواطن ده عمره 25 سنة') &&
  lines.some((l) => l.startsWith('محفظته ')) &&
  lines.includes('احتياطيه المطلوب 15 ذهب') &&
  lines.includes('ومنه 5 ذهب أجور عليه') &&
  lines.includes('حساب النهارده، مش وعد شراء'),
  lines.join(' | '));

const child = citizenClothingPurchaseWearView(state, {
  citizenId: 3, staffedSlots: new Set([sellingKey]),
});
const childLines = visual(child.linesAr);
check('child citizen lines under 12 words',
  childLines.every((l) => words(l) < 12) &&
  childLines.some((l) => l.includes('تحت 15 سنة')),
  childLines.filter((l) => words(l) >= 12).join(' | '));

console.log(`v3840-clothing-view-short-lines ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
