// The same village, run through the game's own path instead of my hand-rolled month loop. If the population holds here,
// the emptying was my harness's missing inputs and not the model's behaviour.
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { readFileSync, writeFileSync } from 'node:fs';
import { makeSlotKey } from '../src/game/production';
import { ageYears } from '../src/game/citizens';

const BASE = 1767225600000, STEP = 30 * 24 * 3600 * 1000;
const seed = Number(process.env.SEED ?? 4242);
const months = Number(process.env.MONTHS ?? 24);
const stockStore = (): any => ({ wheat:0,flour:0,bread:0,cotton:0,flax:0,cloth:0,clothes:0,hide:0,leather:0,shoes:0,tools:0,meal:0,drink:0,fish:0,crops:0,fruit:0,lamb:0,beef:0 });

let s: any = createFreshGameState(BASE, seed, createSeededRng(seed));
// THE GATE'S OWN FOUR, when WITH_FARM=1: a well, a sea, a farm and a house, which is the construction the gate grows
// its population on. The village alone has a shop and a cafe and no food of its own and no housing.
if (process.env.WITH_FARM === '1') {
  const at = (col: number, row: number) => s.cubes.find((c: any) => c.col === col && c.row === row);
  for (const [col, row, themeId] of [[9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house']] as any[]) {
    const cube = at(col, row);
    if (cube) { cube.themeId = themeId; cube.builtAt = 1; }
    else { const spare = s.cubes.find((c: any) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null); if (spare) { spare.themeId = themeId; spare.builtAt = 1; } }
  }
}
const empty = s.cubes.filter((c: any) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null);
const shop = empty[0], cafe = empty[1];
if (shop) { shop.themeId = 'shop'; shop.builtAt = 1; }
if (cafe) { cafe.themeId = 'cafe'; cafe.builtAt = 1; }
const adults = s.citizens.filter((c: any) => ageYears(c, s) >= 18);
if (shop && adults[0]) shop.privateOwnerId = adults[0].id;
const stores: any = { ...(s.chains.stores ?? {}) };
if (shop) stores[makeSlotKey(shop.id, 0)] = { ...stockStore(), crops: 60, fish: 60, fruit: 60, lamb: 60, beef: 60 };
if (cafe) stores[makeSlotKey(cafe.id, 0)] = { ...stockStore(), meal: 60, drink: 60 };
s.chains = { ...s.chains, stores };
if (adults[1] && shop) { adults[1].jobCubeId = shop.id; adults[1].jobSlot = 0; adults[1].jobThemeId = 'shop'; adults[1].employerId = adults[0].id; }
if (adults[2] && cafe) { adults[2].jobCubeId = cafe.id; adults[2].jobSlot = 0; adults[2].jobThemeId = 'cafe'; adults[2].employerId = null; }
for (const c of adults) c.wealth = Math.max(c.wealth, 200);

let savedAt = BASE;
let persisted = serializeGameState(s, savedAt);
// RESUMABLE, because the game's own path costs five to a hundred seconds a month as the population rises.
const SAVE = process.env.SAVE ?? '';
const FROM = Number(process.env.FROM ?? 0);
if (SAVE && FROM > 0) {
  const raw = JSON.parse(readFileSync(SAVE, 'utf8'));
  persisted = raw.persisted; savedAt = raw.savedAt;
}
for (let m = FROM + 1; m <= months; m++) {
  const { restored } = simulateOfflineProgress(persisted, savedAt + STEP);
  s = hydrateGameState(restored);
  savedAt += STEP;
  persisted = serializeGameState(s, savedAt);
  const a = s.citizens.filter((c: any) => ageYears(c, s) >= 18).length;
  const st: any = s.lastMonthStats ?? {};
  console.log(`M${m} seed${seed} population=${s.population} adults=${a} births=${Number(st.births ?? 0)} treasury=${Number(s.gold).toFixed(0)}`);
}
if (SAVE) writeFileSync(SAVE, JSON.stringify({ persisted, savedAt }), 'utf8');
