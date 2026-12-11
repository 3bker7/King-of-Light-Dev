// V3.18 — no eating/drinking/clothes-buying without a real source.
// Daily rollover must not consume warehouse food/water when no real
// distribution/production source stands; shortage + complaint instead.
// Run: bun tests/v318-no-shop-no-life-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { processDayRolloverPeople } from '../src/game/people';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh = createFreshGameState(1);
const warehouse = { ...fresh.warehouse, crops: 100, water: 50 };
const cube = (themeId: any, over: any = {}) => ({ ...fresh.cubes[0], id: 0, owner: 'player', themeId, secondThemeId: null, degraded: false, ...over });

// No shop/producer/well: nothing eaten or drunk, hunger + complaint.
{
  const res: any = processDayRolloverPeople([], { ...warehouse }, 10, 50, 1, 0, fresh.citizens, 0);
  check('no source: warehouse food untouched', res.warehouse.crops === 100, String(res.warehouse.crops));
  check('no source: warehouse water untouched', res.warehouse.water === 50, String(res.warehouse.water));
  check('no source: hunger flagged', res.hungerFlag === true);
  check('no source: complaint names missing shop/source', typeof res.sourceComplaintAr === 'string' && res.sourceComplaintAr.includes('محل'), String(res.sourceComplaintAr));
}
// Real shop + well: eating/drinking happen from the real source chain.
{
  const cubes = [cube('shop'), { ...cube('well'), id: 1 }];
  const res: any = processDayRolloverPeople(cubes as any, { ...warehouse }, 10, 50, 1, 0, fresh.citizens, 0);
  check('shop+well: food consumed', res.warehouse.crops < 100, String(res.warehouse.crops));
  check('shop+well: water consumed', res.warehouse.water < 50, String(res.warehouse.water));
  check('shop+well: no source complaint', !res.sourceComplaintAr);
}
// Producer alternative: a farm is a real food source even without a shop.
{
  const res: any = processDayRolloverPeople([cube('farm')] as any, { ...warehouse }, 10, 50, 1, 0, fresh.citizens, 0);
  check('farm alternative: food consumed', res.warehouse.crops < 100);
  check('farm but no well: water untouched + complaint', res.warehouse.water === 50 && !!res.sourceComplaintAr);
}
// Degraded shop is not a source.
{
  const res: any = processDayRolloverPeople([cube('shop', { degraded: true })] as any, { ...warehouse }, 10, 50, 1, 0, fresh.citizens, 0);
  check('degraded shop: food untouched', res.warehouse.crops === 100);
}
// Clothes/drink venues already gated in spending — pin the gates.
{
  const spending = read('src/game/spending.ts');
  check('clothes only from staffed stocked clothing shop', spending.includes("s.themeId !== 'clothing_shop'") && spending.includes('store.clothes <= 0'));
  check('cafe drink only from stocked venue', spending.includes('store.drink <= 0'));
  check('food basket only from points of sale', spending.includes('listFoodPointsOfSale') || spending.includes('posList'));
}
check('version V3.18', read('src/game/updateGuard.ts').includes("'V3.18'") && read('index.html').includes('V3.18'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
