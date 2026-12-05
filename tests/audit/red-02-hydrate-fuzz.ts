// RED-02 — HYDRATE FUZZING: hostile structures, forged cubes, ownership forgery, estate/trust forgery.
// Run: bun tests/audit/red-02-hydrate-fuzz.ts
import { createFreshGameState, hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import {
  sanitizeVisualSelectionOnHydrate, canActivatePackage, isPackageOwned,
  resolveOutfitPaletteId, resolveBuildingPackage, TESTING_FREE,
} from '../../repo/src/game/themePackages';
import { totalWorldGold } from '../../repo/src/game/goldLedger';
import type { PersistedSaveData } from '../../repo/src/game/types';

const NOW = 1_700_000_000_000;
const fresh = createFreshGameState(NOW);
const base = serializeGameState(fresh, NOW);
const clone = (): any => JSON.parse(JSON.stringify(base));
const hyd = (s: any) => hydrateGameState(s as PersistedSaveData);

console.log(`TESTING_FREE=${TESTING_FREE}`);

// 2a. __proto__ pollution attempts
{
  const s = clone();
  const evil = JSON.parse('{"__proto__":{"polluted_red":"YES"}}');
  Object.assign(s, evil);
  s.citizens = s.citizens.map((c: any) => JSON.parse(JSON.stringify(c).replace('{', '{"__proto__":{"polluted_red2":"YES"},')));
  try { hyd(s); } catch (e) { console.log(`2a hydrate threw: ${String(e).slice(0, 120)}`); }
  console.log(`2a proto pollution: ({}).polluted_red=${(Object.prototype as any).polluted_red} ({}).polluted_red2=${(Object.prototype as any).polluted_red2}`);
  delete (Object.prototype as any).polluted_red; delete (Object.prototype as any).polluted_red2;
}
// 2b. deeply nested junk in citizen fields
{
  const s = clone();
  let deep: any = { leaf: 1 }; for (let i = 0; i < 2000; i++) deep = { a: deep };
  s.citizens[0].attrs = deep; s.citizens[0].name = deep;
  const t = Date.now();
  try { const h: any = hyd(s); console.log(`2b deep nesting: hydrated in ${Date.now() - t}ms, citizen[0].name type=${typeof h.citizens[0].name}, attrs.physical=${h.citizens[0].attrs.physical}`); }
  catch (e) { console.log(`2b deep nesting THREW: ${String(e).slice(0, 150)}`); }
}
// 2c. junk arrays: 100k junk entries in citizens / estates / graves
{
  const s = clone();
  s.citizens = Array.from({ length: 100_000 }, (_, i) => (i % 3 === 0 ? null : i % 3 === 1 ? 42 : 'junk'));
  s.population = 10;
  const t = Date.now();
  try { const h: any = hyd(s); console.log(`2c1 100k junk citizens: hydrated in ${Date.now() - t}ms -> citizens=${h.citizens.length} (target pop 10)`); }
  catch (e) { console.log(`2c1 THREW: ${String(e).slice(0, 150)}`); }
}
{
  const s = clone();
  s.estates = Array.from({ length: 100_000 }, () => ({ citizenId: 999999, name: 'x', shares: [] }));
  s.cemetery = { graves: Array.from({ length: 100_000 }, () => ({ citizenId: 999999 })) };
  const t = Date.now();
  try { const h: any = hyd(s); console.log(`2c2 100k junk estates/graves (no eternal record): hydrated in ${Date.now() - t}ms -> estates=${h.estates.length} graves=${h.cemetery.graves.length}`); }
  catch (e) { console.log(`2c2 THREW: ${String(e).slice(0, 150)}`); }
}
// 2d. wrong types in every top-level field
for (const [field, val] of [
  ['gold', 'abc'], ['gold', '5000'], ['gold', null], ['gold', [1e9]], ['gold', { v: 1e9 }],
  ['warehouse', null], ['warehouse', 'x'], ['prices', null], ['cubes', 'x'],
  ['citizens', 'x'], ['citizens', 42], ['totalMonths', '999'], ['day', 'x'], ['level', 99],
  ['reputation', 'x'], ['bankTrust', 1e9], ['bankTrust', -50],
] as Array<[string, any]>) {
  const s = clone(); s[field] = val;
  try { const h: any = hyd(s); console.log(`2d ${field}=${JSON.stringify(val)?.slice(0, 20)} -> gold=${h.gold} bankTrust=${h.bankTrust} level=${h.level} totalMonths=${h.totalMonths} day=${h.day} warehouseType=${typeof h.warehouse}`); }
  catch (e) { console.log(`2d ${field}=${JSON.stringify(val)?.slice(0, 20)} -> HYDRATE THREW: ${String(e).slice(0, 120)}`); }
}
// 2e. FORGED CUBES: all 144 owned + built
{
  const s = clone();
  s.cubes = s.cubes.map((c: any) => ({ ...c, owner: 'player', themeId: 'grand_market', secondThemeId: 'grand_market', builtAt: 1, secondBuiltAt: 1, progress: 0, secondProgress: 0 }));
  const h: any = hyd(s);
  const owned = h.cubes.filter((c: any) => c.owner === 'player').length;
  const markets = h.cubes.filter((c: any) => c.themeId === 'grand_market').length;
  console.log(`2e forged cubes: owned=${owned}/144 grand_markets=${markets} (fresh game owned=${fresh.cubes.filter((c: any) => c.owner === 'player').length})`);
}
{
  const s = clone();
  s.cubes = s.cubes.map((c: any) => ({ ...c, owner: 'bank', bankAskPrice: 1, themeId: null, secondThemeId: null }));
  const h: any = hyd(s);
  console.log(`2e2 all cubes owner=bank ask=1: bankOwned=${h.cubes.filter((c: any) => c.owner === 'bank').length} askPrices=${new Set(h.cubes.map((c: any) => c.bankAskPrice)).size} distinct, first=${h.cubes[0].bankAskPrice}`);
}
{
  // forged cube ids / rows out of range
  const s = clone();
  s.cubes[0] = { ...s.cubes[0], id: 99999, row: 999, col: 999, owner: 'player', themeId: 'palace' };
  try { const h: any = hyd(s); console.log(`2e3 cube id/row/col forged: cube[0].id=${h.cubes[0].id} row=${h.cubes[0].row} owner=${h.cubes[0].owner} theme=${h.cubes[0].themeId}`); }
  catch (e) { console.log(`2e3 THREW: ${String(e).slice(0, 120)}`); }
}
// 2f. OWNERSHIP FORGERY via visualSelection
{
  const forged = sanitizeVisualSelectionOnHydrate({ packageId: 'pharaonic', overrides: { palace: 'pharaonic', house: 'pharaonic', mosque: 'pharaonic', shop: 'pharaonic', grand_market: 'pharaonic' }, ownedPackages: ['base', 'pharaonic', 'bogus_pkg'] });
  console.log(`2f1 crafted ownedPackages=[base,pharaonic,bogus] -> survived=${JSON.stringify(forged.ownedPackages)} isPackageOwned(pharaonic)=${isPackageOwned(forged, 'pharaonic')} canActivate=${canActivatePackage(forged, 'pharaonic')} outfitPalette=${resolveOutfitPaletteId(forged)}`);
}
{
  // packageId applied WITHOUT ownership claim at all
  const forged = sanitizeVisualSelectionOnHydrate({ packageId: 'pharaonic', overrides: {}, ownedPackages: ['base'] });
  console.log(`2f2 packageId=pharaonic but ownedPackages=[base] only -> packageId=${forged.packageId} owned=${JSON.stringify(forged.ownedPackages)} resolveBuildingPackage(palace)=${resolveBuildingPackage(forged, 'palace')} outfit=${resolveOutfitPaletteId(forged)} (activation guard canActivate=${canActivatePackage(forged, 'pharaonic')} is NOT consulted by hydrate/resolve)`);
}
{
  const s = clone();
  s.visualSelection = { packageId: 'pharaonic', overrides: {}, ownedPackages: ['base', 'pharaonic'] };
  const h: any = hyd(s);
  console.log(`2f3 full-save hydrate: visualSelection=${JSON.stringify(h.visualSelection)}`);
}
// 2g. ESTATES: pre-settled + duplicate unsettled for same deceased; forged eternal record
{
  const s = clone();
  s.eternalRecord = [{ citizenId: 424242, name: 'ميت مزور', gender: 'm', birthMonth: 0, deathMonth: 0, ageAtDeathYears: 50, causeAr: 'x', householdId: 1, wealthAtDeath: 1e9, spouseId: null, childCount: 0 }];
  const estate: any = { citizenId: 424242, name: 'ميت مزور', deathMonth: 0, settledMonth: 0, goldFromWealth: 1e9, trustFoldedGold: 0, liquidationGold: 0, goldTotal: 1e9, primaryHeirId: s.citizens[0].id, custodianId: null, shares: [{ heirId: s.citizens[0].id, relationAr: 'وارث', weight: 1, gold: 1e9, inTrust: false, cubeIds: [], outfitCount: 0 }], toPalace: 0, outfitsDonated: 0, homeCubeId: null };
  s.estates = [estate, { ...estate, settledMonth: 5 }, { ...estate, goldTotal: 5e8 }];
  const h: any = hyd(s);
  console.log(`2g1 forged eternalRecord+3 duplicate estates (goldTotal 1e9): eternal=${h.eternalRecord.length} estates surviving=${h.estates.length} goldTotals=${JSON.stringify(h.estates.map((e: any) => e.goldTotal))} heir citizen wealth after hydrate=${h.citizens.find((c: any) => c.id === s.citizens[0].id)?.wealth} (no re-payout at hydrate = ${h.citizens.find((c: any) => c.id === s.citizens[0].id)?.wealth === fresh.citizens[0].wealth ? 'HELD at hydrate' : 'CHANGED'})`);
}
// 2h. TRUSTS: huge / negative / early-release attempt
{
  const s = clone();
  const heir = s.citizens[0];
  s.palaceOfPeople = { gold: 1e9, heldEstates: 1e9 }; // forged custody cap (palace sanitizer caps heldEstates at gold — both forged together)
  s.inheritanceTrusts = { [heir.id]: 500_000_000 };
  const h: any = hyd(s);
  console.log(`2h1 trust=5e8 for living heir with forged palace gold/heldEstates=1e9 -> trusts=${JSON.stringify(h.inheritanceTrusts)} palace=${JSON.stringify(h.palaceOfPeople)}`);
}
{
  const s = clone();
  const heir = s.citizens[0];
  s.inheritanceTrusts = { [heir.id]: -5000 };
  const h: any = hyd(s);
  console.log(`2h2 negative trust -> trusts=${JSON.stringify(h.inheritanceTrusts)} (expect {} if held)`);
}
{
  const s = clone();
  s.inheritanceTrusts = { 999999: 1000 }; // dead/nonexistent heir
  const h: any = hyd(s);
  console.log(`2h3 trust for nonexistent citizen 999999 -> trusts=${JSON.stringify(h.inheritanceTrusts)} (expect {} if held)`);
}
{
  // trust exceeding palace held custody with HONEST palace (fresh: heldEstates=0)
  const s = clone();
  s.inheritanceTrusts = { [s.citizens[0].id]: 1000 };
  const h: any = hyd(s);
  console.log(`2h4 trust=1000 but honest heldEstates=${fresh.palaceOfPeople.heldEstates} -> trusts=${JSON.stringify(h.inheritanceTrusts)} (expect {} if cap held)`);
}
{
  // Early release: minor heir whose trust should release only at majority.
  // Make citizens[0] a minor: birthMonth = totalMonths-12 (1 year old), trust 7777, palace honestly funded.
  const s = clone();
  s.palaceOfPeople = { gold: 100000, heldEstates: 7777 };
  const minor = s.citizens[0];
  minor.birthMonth = 0; s.totalMonths = 12; s.day = 361; // age 12 months
  s.inheritanceTrusts = { [minor.id]: 7777 };
  const before: any = hyd(s);
  console.log(`2h5 minor trust setup: age months=${before.totalMonths - before.citizens.find((c: any) => c.id === minor.id).birthMonth} trust=${JSON.stringify(before.inheritanceTrusts)} wealth=${before.citizens.find((c: any) => c.id === minor.id).wealth}`);
  // Jump ~17 years offline (capped at 90 game days / 3 months by offline sim) — trust must NOT release early
  const ser = serializeGameState(before, NOW);
  const { restored } = simulateOfflineProgress(ser, NOW + 200 * 24 * 3600 * 1000);
  const after: any = hyd(restored as any);
  const w = after.citizens.find((c: any) => c.id === minor.id)?.wealth;
  console.log(`2h5 after max offline (3 months): minor wealth=${w} trust=${JSON.stringify(after.inheritanceTrusts)} (early release would show wealth +7777 while still a minor)`);
}
// 2i. ledger forgery (display-only?)
{
  const s = clone();
  s.ledger = [{ id: 'led-1-999999', day: 1, kind: 'gift', amount: 1e12, labelAr: 'forged' }];
  const h: any = hyd(s);
  console.log(`2i forged ledger entry amount=1e12 -> ledger=${JSON.stringify(h.ledger)} gold=${h.gold} (gold unchanged = display-only)`);
}
// 2j. chains store forgery on a forged chain cube
{
  const s = clone();
  const target = s.cubes.find((c: any) => c.owner === 'player');
  if (target) { target.themeId = 'bakery'; }
  const key = `${target.id}:0`;
  s.chains = { stores: { [key]: { wheat: 1e9, flour: 1e9, bread: 1e9, cotton: 0, cloth: 0, clothes: 0, meal: 0, drink: 0 } }, jobs: [], progress: {}, nextJobId: 1, tick: 0, totals: {}, specializationByProvince: {} };
  try { const h: any = hyd(s); console.log(`2j chain store wheat=1e9 on bakery slot ${key} -> store=${JSON.stringify(h.chains.stores[key])}`); }
  catch (e) { console.log(`2j THREW: ${String(e).slice(0, 150)}`); }
}
console.log('\nRED-02 DONE');
